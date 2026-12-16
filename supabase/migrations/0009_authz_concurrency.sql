-- SX — QA remediation for PR #11 (U02). Additive, non-destructive.
--   D2: add the patients-module authorization gate to set_task_status so op D
--       matches every sibling write RPC (intake_inquiry / move_stage /
--       create_task / add_note). Pre-existing gap inherited from 0007.
--   D1: give move_stage an optimistic-concurrency guard so concurrent stage
--       moves cannot silently last-write-wins; a stale expected version raises
--       a conflict the client surfaces as revert → refresh → compare (spec §4B).
-- Local/synthetic only — apply via `supabase db reset`, never remote.

-- ── D2: set_task_status gains the module gate ───────────────────────────────
create or replace function set_task_status(p_task uuid, p_done boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ws      uuid := private.auth_workspace();
  v_loc     uuid;
  v_contact uuid;
  v_title   text;
begin
  if v_ws is null then
    raise exception 'no_workspace' using errcode = '42501';
  end if;

  select location_id, contact_id, title into v_loc, v_contact, v_title
  from tasks where id = p_task and workspace_id = v_ws;
  if v_loc is null then
    raise exception 'not_found_or_denied' using errcode = '42501';
  end if;

  -- Toggling a task is a patient-record action: require the module, like the
  -- sibling RPCs. (Definer rights bypass RLS, so re-check here.)
  if not private.auth_has_module('patients') then
    raise exception 'module_denied' using errcode = '42501';
  end if;
  if not private.auth_can_location(v_loc) then
    raise exception 'location_denied' using errcode = '42501';
  end if;

  update tasks
    set status       = case when p_done then 'done' else 'open' end,
        completed_at = case when p_done then now() else null end
  where id = p_task and workspace_id = v_ws;

  insert into activities (workspace_id, location_id, contact_id, kind, actor_id, summary, detail)
  values (v_ws, v_loc, v_contact,
          case when p_done then 'task_completed' else 'task_created' end,
          auth.uid(),
          case when p_done then 'Task completed: ' else 'Task reopened: ' end || coalesce(v_title, ''),
          null);
end;
$$;

revoke all on function set_task_status(uuid, boolean) from public, anon;
grant execute on function set_task_status(uuid, boolean) to authenticated;

-- ── D1: move_stage optimistic-concurrency guard ─────────────────────────────
-- Replace the 2-arg function with a 3-arg overload whose new trailing parameter
-- is OPTIONAL (defaults null), so existing 2-arg callers keep working unchanged
-- while the client passes the version it last read to detect a concurrent move.
drop function if exists move_stage(uuid, text);

create or replace function move_stage(
  p_entry            uuid,
  p_to_stage_key     text,
  p_expected_version int default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ws       uuid := private.auth_workspace();
  v_opp      uuid;
  v_loc      uuid;
  v_contact  uuid;
  v_from     text;
  v_to       uuid;
  v_pipeline uuid;
  v_version  int;
begin
  select pe.opportunity_id, pe.pipeline_id, o.location_id, o.contact_id, sf.key, pe.version
  into v_opp, v_pipeline, v_loc, v_contact, v_from, v_version
  from pipeline_entries pe
  join opportunities o on o.id = pe.opportunity_id
  join pipeline_stages sf on sf.id = pe.stage_id
  where pe.id = p_entry and pe.workspace_id = v_ws;

  if v_opp is null then
    raise exception 'not_found_or_denied' using errcode = '42501';
  end if;

  if not private.auth_has_module('patients') then
    raise exception 'module_denied' using errcode = '42501';
  end if;
  if not private.auth_can_location(v_loc) then
    raise exception 'location_denied' using errcode = '42501';
  end if;

  -- Optimistic concurrency: if the caller supplied the version it last read and
  -- the row has since advanced, refuse rather than silently overwrite the other
  -- mover's result. errcode 40001 (serialization_failure) => a retriable
  -- conflict the adapter maps to ConflictError.
  if p_expected_version is not null and v_version <> p_expected_version then
    raise exception 'stale_version' using errcode = '40001';
  end if;

  select id into v_to from pipeline_stages
  where pipeline_id = v_pipeline and key = p_to_stage_key;
  if v_to is null then raise exception 'bad_stage'; end if;

  update pipeline_entries
    set stage_id = v_to, updated_at = now(), version = version + 1
  where id = p_entry and workspace_id = v_ws;

  -- Append-only history. Outcome (booked/attended) is NOT set here.
  insert into activities (workspace_id, location_id, contact_id, kind, actor_id, summary, detail)
  values (v_ws, v_loc, v_contact, 'stage_change', auth.uid(),
          'Stage changed', v_from || ' -> ' || p_to_stage_key);
end;
$$;

revoke all on function move_stage(uuid, text, int) from public, anon;
grant execute on function move_stage(uuid, text, int) to authenticated;

-- ── D1 (client reconcile): expose the pipeline-entry version in the read model
-- so the UI knows the version to pass back as p_expected_version. Appends a
-- column (create-or-replace view only allows additions at the end).
create or replace view contact_pipeline
with (security_invoker = true) as
select
  c.id,
  c.workspace_id,
  c.location_id,
  c.type,
  c.first_name,
  c.last_name,
  c.phone,
  c.email,
  c.source,
  c.source_provenance,
  c.consent,
  c.archived,
  c.created_by,
  c.created_at,
  o.confidence,
  ps.key          as stage_key,
  pe.id           as pipeline_entry_id,
  pe.updated_at   as updated_at,
  pe.version      as pipeline_entry_version
from contacts c
left join opportunities   o  on o.contact_id = c.id and o.workspace_id = c.workspace_id
left join pipeline_entries pe on pe.opportunity_id = o.id and pe.workspace_id = c.workspace_id
left join pipeline_stages  ps on ps.id = pe.stage_id;

grant select on contact_pipeline to authenticated;

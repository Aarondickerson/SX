-- SX — server-of-record read/write path for TASKS + ACTIVITY (U01/U02).
-- Additive and non-destructive. Extends the already-RLS'd tasks/activities
-- tables (0001 schema, 0002 policies, 0006 hardening) with:
--   • a security_invoker read model per entity (RLS applies to the CALLER);
--   • idempotent, authorization-checked write RPCs that mirror the
--     intake_inquiry / move_stage patterns (private.* helpers, append-only
--     activity log, least-privilege EXECUTE).
-- No change to the default-off VITE_DATA_BACKEND flag behaviour (server SQL
-- only). Local/synthetic only — apply via `supabase db reset`, never remote.

-- ── Additive columns on tasks (align the server row with the domain model) ───
-- kind mirrors the UI TaskKind; completed_at records when a task was finished
-- (needed for the "done <time>" display + append-only completion history).
alter table tasks add column if not exists kind text not null default 'followup'
  check (kind in ('call','message','confirm','followup','review'));
alter table tasks add column if not exists completed_at timestamptz;

-- ── Read models (security_invoker => caller's RLS on tasks/activities/contacts
--    is enforced; a view can never widen tenant/location/role scope) ──────────
create or replace view task_board with (security_invoker = true) as
select
  t.id,
  t.workspace_id,
  t.location_id,
  t.contact_id,
  t.title,
  t.kind,
  t.status,
  t.assignee_id,
  t.due_at,
  t.created_at,
  t.completed_at,
  c.first_name as contact_first_name,
  c.last_name  as contact_last_name
from tasks t
left join contacts c on c.id = t.contact_id and c.workspace_id = t.workspace_id;

create or replace view activity_feed with (security_invoker = true) as
select
  a.id,
  a.workspace_id,
  a.location_id,
  a.contact_id,
  a.kind,
  a.actor_id,
  a.summary,
  a.detail,
  a.created_at,
  c.first_name as contact_first_name,
  c.last_name  as contact_last_name
from activities a
left join contacts c on c.id = a.contact_id and c.workspace_id = a.workspace_id;

grant select on task_board    to authenticated;
grant select on activity_feed to authenticated;

-- ── Write RPCs (security definer; scope derived from the session, never from a
--    client-supplied workspace id). Each re-checks the same gates the table
--    policies enforce, since definer rights bypass RLS. ─────────────────────────

-- Create a task against a contact, atomically + idempotently, and append a
-- 'task_created' activity. Location is derived from the contact (authoritative).
create or replace function create_task(
  p_key     uuid,
  p_contact uuid,
  p_title   text,
  p_kind    text default 'followup',
  p_due     timestamptz default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_ws       uuid := private.auth_workspace();
  v_existing uuid;
  v_loc      uuid;
  v_task     uuid;
begin
  if v_ws is null then
    raise exception 'no_workspace' using errcode = '42501';
  end if;

  -- Authorization (definer bypasses RLS): a task is a patient-record action, so
  -- require the patients module + an allowed location, mirroring the policies.
  if not private.auth_has_module('patients') then
    raise exception 'module_denied' using errcode = '42501';
  end if;

  -- Derive the location from the contact; also proves the contact is in-tenant.
  select location_id into v_loc from contacts
  where id = p_contact and workspace_id = v_ws;
  if v_loc is null then
    raise exception 'not_found_or_denied' using errcode = '42501';
  end if;
  if not private.auth_can_location(v_loc) then
    raise exception 'location_denied' using errcode = '42501';
  end if;

  -- Server-side validation (authoritative; client Zod is advisory).
  if coalesce(trim(p_title), '') = '' then
    raise exception 'missing_title' using errcode = '23514';
  end if;
  if p_kind not in ('call','message','confirm','followup','review') then
    raise exception 'invalid_kind' using errcode = '23514';
  end if;

  -- Idempotency: same key -> return the original result, write nothing.
  select result_ref into v_existing
  from idempotency_keys where workspace_id = v_ws and key = p_key;
  if v_existing is not null then
    return v_existing;
  end if;

  insert into tasks (workspace_id, location_id, contact_id, title, kind, assignee_id, due_at)
  values (v_ws, v_loc, p_contact, trim(p_title), p_kind, auth.uid(), p_due)
  returning id into v_task;

  insert into activities (workspace_id, location_id, contact_id, kind, actor_id, summary, detail)
  values (v_ws, v_loc, p_contact, 'task_created', auth.uid(),
          'Task created: ' || trim(p_title), null);

  insert into idempotency_keys (workspace_id, key, created_by, result_ref)
  values (v_ws, p_key, auth.uid(), v_task);

  return v_task;
end;
$$;

-- Toggle a task open/done and append the matching activity (mirrors the local
-- toggleTask: 'task_completed' on done, 'task_created' on reopen).
create or replace function set_task_status(p_task uuid, p_done boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ws      uuid := private.auth_workspace();
  v_loc     uuid;
  v_contact uuid;
  v_title   text;
begin
  select location_id, contact_id, title into v_loc, v_contact, v_title
  from tasks where id = p_task and workspace_id = v_ws;
  if v_loc is null then
    raise exception 'not_found_or_denied' using errcode = '42501';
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

-- ── Least-privilege EXECUTE: revoke from anon/public, grant to authenticated ─
revoke all on function create_task(uuid, uuid, text, text, timestamptz) from public, anon;
revoke all on function set_task_status(uuid, boolean) from public, anon;
grant execute on function create_task(uuid, uuid, text, text, timestamptz) to authenticated;
grant execute on function set_task_status(uuid, boolean) to authenticated;

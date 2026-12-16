-- SX inquiry-intake slice — RLS / least-privilege hardening.
-- Additive, non-destructive. Resolves audit findings:
--   M1 — every policy is scoped `to authenticated` (anon is never subject to a
--        permissive policy, even if a future grant reached a table).
--   M2 — the SECURITY DEFINER scope helpers move out of the API-exposed `public`
--        schema into `private`, so they are no longer reachable at /rest/v1/rpc.
--   M3 — EXECUTE on the write RPCs is revoked from anon/public and granted only
--        to authenticated.
-- Behaviour for authenticated callers is unchanged; the default-off data flag
-- is unaffected (this is server-side SQL only).

-- ── M2: relocate the scope helpers to a non-exposed `private` schema ─────────
-- `private` is NOT in config.jsonc `schemas` (only public/graphql_public), so
-- PostgREST does not expose these functions. search_path stays pinned to public
-- so their bodies resolve base tables; cross-helper calls are schema-qualified.
create schema if not exists private;

create or replace function private.auth_workspace() returns uuid
language sql stable security definer set search_path = public as $$
  select m.workspace_id from workspace_memberships m
  where m.user_id = auth.uid() limit 1;
$$;

create or replace function private.auth_can_location(loc uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from workspace_memberships m
    where m.user_id = auth.uid()
      and m.workspace_id = private.auth_workspace()
      and (m.all_locations or loc = any(m.location_ids))
  );
$$;

create or replace function private.auth_has_module(mod text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from workspace_memberships m
    join roles r on r.key = m.role_key
    where m.user_id = auth.uid()
      and m.workspace_id = private.auth_workspace()
      and ('*' = any(r.modules) or mod = any(r.modules))
  );
$$;

-- Lock down the private schema: no PUBLIC/anon access; authenticated may call
-- the helpers (required for policy evaluation) but the schema is unexposed.
revoke all on schema private from public;
grant usage on schema private to authenticated;
revoke all on function private.auth_workspace() from public;
revoke all on function private.auth_can_location(uuid) from public;
revoke all on function private.auth_has_module(text) from public;
grant execute on function private.auth_workspace() to authenticated;
grant execute on function private.auth_can_location(uuid) to authenticated;
grant execute on function private.auth_has_module(text) to authenticated;

-- ── M1: recreate every policy scoped `to authenticated`, referencing the ─────
-- relocated private.* helpers. Drop-then-create so the old public-helper
-- references are released (lets us drop the public helpers below).
drop policy if exists contacts_select on contacts;
drop policy if exists contacts_insert on contacts;
drop policy if exists contacts_update on contacts;
create policy contacts_select on contacts for select to authenticated using (
  workspace_id = private.auth_workspace() and private.auth_can_location(location_id) and private.auth_has_module('patients'));
create policy contacts_insert on contacts for insert to authenticated with check (
  workspace_id = private.auth_workspace() and private.auth_can_location(location_id) and private.auth_has_module('patients'));
create policy contacts_update on contacts for update to authenticated using (
  workspace_id = private.auth_workspace() and private.auth_can_location(location_id) and private.auth_has_module('patients'))
  with check (workspace_id = private.auth_workspace() and private.auth_can_location(location_id));

drop policy if exists opp_rw on opportunities;
create policy opp_rw on opportunities for all to authenticated using (
  workspace_id = private.auth_workspace() and private.auth_can_location(location_id) and private.auth_has_module('patients'))
  with check (workspace_id = private.auth_workspace() and private.auth_can_location(location_id));

drop policy if exists pe_rw on pipeline_entries;
create policy pe_rw on pipeline_entries for all to authenticated using (
  workspace_id = private.auth_workspace() and private.auth_has_module('patients')
  and exists (select 1 from opportunities o where o.id = pipeline_entries.opportunity_id
              and o.workspace_id = pipeline_entries.workspace_id and private.auth_can_location(o.location_id)))
  with check (workspace_id = private.auth_workspace());

drop policy if exists tasks_select on tasks;
drop policy if exists tasks_insert on tasks;
drop policy if exists tasks_update on tasks;
create policy tasks_select on tasks for select to authenticated using (
  workspace_id = private.auth_workspace() and private.auth_can_location(location_id));
create policy tasks_insert on tasks for insert to authenticated with check (
  workspace_id = private.auth_workspace() and private.auth_can_location(location_id));
create policy tasks_update on tasks for update to authenticated using (
  workspace_id = private.auth_workspace() and private.auth_can_location(location_id))
  with check (workspace_id = private.auth_workspace() and private.auth_can_location(location_id));

drop policy if exists act_select on activities;
drop policy if exists act_insert on activities;
create policy act_select on activities for select to authenticated using (
  workspace_id = private.auth_workspace() and (location_id is null or private.auth_can_location(location_id)));
create policy act_insert on activities for insert to authenticated with check (
  workspace_id = private.auth_workspace()
  and (location_id is null or private.auth_can_location(location_id))
  and (actor_id is null or actor_id = auth.uid()));

drop policy if exists idem_rw on idempotency_keys;
create policy idem_rw on idempotency_keys for all to authenticated using (
  workspace_id = private.auth_workspace() and created_by = auth.uid())
  with check (workspace_id = private.auth_workspace() and created_by = auth.uid());

drop policy if exists audit_select on audit_logs;
create policy audit_select on audit_logs for select to authenticated using (
  workspace_id = private.auth_workspace() and private.auth_has_module('settings'));

drop policy if exists wm_select on workspace_memberships;
drop policy if exists wm_write on workspace_memberships;
create policy wm_select on workspace_memberships for select to authenticated using (
  workspace_id = private.auth_workspace() and (user_id = auth.uid() or private.auth_has_module('settings')));
create policy wm_write on workspace_memberships for all to authenticated using (
  workspace_id = private.auth_workspace() and private.auth_has_module('settings'))
  with check (workspace_id = private.auth_workspace() and private.auth_has_module('settings'));

drop policy if exists ws_select on workspaces;
drop policy if exists loc_select on locations;
drop policy if exists pl_select on pipelines;
drop policy if exists pls_select on pipeline_stages;
create policy ws_select  on workspaces      for select to authenticated using (id = private.auth_workspace());
create policy loc_select on locations       for select to authenticated using (workspace_id = private.auth_workspace());
create policy pl_select  on pipelines       for select to authenticated using (workspace_id = private.auth_workspace());
create policy pls_select on pipeline_stages for select to authenticated using (workspace_id = private.auth_workspace());

drop policy if exists roles_select on roles;
create policy roles_select on roles for select to authenticated using (true);

drop policy if exists brand_select on workspace_branding;
drop policy if exists brand_write on workspace_branding;
create policy brand_select on workspace_branding for select to authenticated using (
  workspace_id = private.auth_workspace());
create policy brand_write on workspace_branding for all to authenticated using (
  workspace_id = private.auth_workspace() and private.auth_has_module('settings'))
  with check (workspace_id = private.auth_workspace() and private.auth_has_module('settings'));

-- Now that no policy references them, drop the public-schema helpers (M2).
drop function if exists public.auth_workspace();
drop function if exists public.auth_can_location(uuid);
drop function if exists public.auth_has_module(text);

-- ── Recreate the write RPCs to call the relocated private.* helpers ──────────
create or replace function intake_inquiry(
  p_key       uuid,
  p_location  uuid,
  p_first     text,
  p_last      text,
  p_phone     text,
  p_email     text,
  p_source    text,
  p_consent   text,
  p_service   text default null,
  p_with_task boolean default false,
  p_task_title text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_ws       uuid := private.auth_workspace();
  v_existing uuid;
  v_contact  uuid;
  v_opp      uuid;
  v_pipeline uuid;
  v_stage    uuid;
begin
  if v_ws is null then
    raise exception 'no_workspace' using errcode = '42501';
  end if;

  if not private.auth_has_module('patients') then
    raise exception 'module_denied' using errcode = '42501';
  end if;
  if not private.auth_can_location(p_location) then
    raise exception 'location_denied' using errcode = '42501';
  end if;

  if coalesce(trim(p_first),'') = '' or coalesce(trim(p_last),'') = '' then
    raise exception 'missing_name' using errcode = '23514';
  end if;
  if p_phone is null and p_email is null then
    raise exception 'missing_contact_method' using errcode = '23514';
  end if;
  if p_consent not in ('opted_in','opted_out','unknown') then
    raise exception 'invalid_consent' using errcode = '23514';
  end if;

  select result_ref into v_existing
  from idempotency_keys where workspace_id = v_ws and key = p_key;
  if v_existing is not null then
    return v_existing;
  end if;

  insert into contacts (workspace_id, location_id, type, first_name, last_name,
                        phone, email, source, source_provenance, consent, created_by)
  values (v_ws, p_location, 'inquiry', trim(p_first), trim(p_last), p_phone, p_email,
          p_source, case when p_source = 'unknown' then 'unknown' else 'reported' end,
          p_consent, auth.uid())
  returning id into v_contact;

  insert into opportunities (workspace_id, location_id, contact_id)
  values (v_ws, p_location, v_contact) returning id into v_opp;

  select p.id, s.id into v_pipeline, v_stage
  from pipelines p
  join pipeline_stages s on s.pipeline_id = p.id and s.key = 'new'
  where p.workspace_id = v_ws
  order by s.position limit 1;

  insert into pipeline_entries (workspace_id, opportunity_id, pipeline_id, stage_id)
  values (v_ws, v_opp, v_pipeline, v_stage);

  if p_with_task then
    insert into tasks (workspace_id, location_id, contact_id, title, assignee_id)
    values (v_ws, p_location, v_contact, p_task_title, auth.uid());  -- null title -> rollback
  end if;

  insert into activities (workspace_id, location_id, contact_id, kind, actor_id, summary, detail)
  values (v_ws, p_location, v_contact, 'created', auth.uid(), 'Inquiry created', p_service);

  insert into idempotency_keys (workspace_id, key, created_by, result_ref)
  values (v_ws, p_key, auth.uid(), v_contact);

  return v_contact;
end;
$$;

create or replace function move_stage(p_entry uuid, p_to_stage_key text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ws     uuid := private.auth_workspace();
  v_opp    uuid;
  v_loc    uuid;
  v_contact uuid;
  v_from   text;
  v_to     uuid;
  v_to_lbl text;
  v_from_lbl text;
  v_pipeline uuid;
begin
  select pe.opportunity_id, pe.pipeline_id, o.location_id, o.contact_id,
         sf.key, sf.key
  into v_opp, v_pipeline, v_loc, v_contact, v_from, v_from_lbl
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

  select id into v_to from pipeline_stages
  where pipeline_id = v_pipeline and key = p_to_stage_key;
  if v_to is null then raise exception 'bad_stage'; end if;

  update pipeline_entries
    set stage_id = v_to, updated_at = now(), version = version + 1
  where id = p_entry and workspace_id = v_ws;

  insert into activities (workspace_id, location_id, contact_id, kind, actor_id, summary, detail)
  values (v_ws, v_loc, v_contact, 'stage_change', auth.uid(),
          'Stage changed', v_from || ' -> ' || p_to_stage_key);
end;
$$;

-- ── M3: least-privilege EXECUTE on the write RPCs ────────────────────────────
revoke all on function intake_inquiry(uuid, uuid, text, text, text, text, text, text, text, boolean, text) from public, anon;
revoke all on function move_stage(uuid, text) from public, anon;
grant execute on function intake_inquiry(uuid, uuid, text, text, text, text, text, text, text, boolean, text) to authenticated;
grant execute on function move_stage(uuid, text) to authenticated;

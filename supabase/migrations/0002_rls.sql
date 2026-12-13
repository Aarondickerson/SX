-- SX inquiry-intake slice — Row Level Security.
-- Scope derives ONLY from auth.uid()/memberships, never from client payload
-- (findings S3/S4). Grants are for the authenticated role; the service role
-- bypasses RLS and is confined to reviewed server jobs.

-- ── Scope helpers ────────────────────────────────────────────────────────────
create or replace function auth_workspace() returns uuid
language sql stable security definer set search_path = public as $$
  select m.workspace_id from workspace_memberships m
  where m.user_id = auth.uid() limit 1;
$$;

create or replace function auth_can_location(loc uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from workspace_memberships m
    where m.user_id = auth.uid()
      and m.workspace_id = auth_workspace()
      and (m.all_locations or loc = any(m.location_ids))
  );
$$;

create or replace function auth_has_module(mod text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from workspace_memberships m
    join roles r on r.key = m.role_key
    where m.user_id = auth.uid()
      and m.workspace_id = auth_workspace()
      and ('*' = any(r.modules) or mod = any(r.modules))
  );
$$;

alter table contacts              enable row level security;
alter table opportunities         enable row level security;
alter table pipeline_entries      enable row level security;
alter table tasks                 enable row level security;
alter table activities            enable row level security;
alter table idempotency_keys      enable row level security;
alter table audit_logs            enable row level security;
alter table workspace_memberships enable row level security;

-- contacts: tenant + location + module('patients')
create policy contacts_select on contacts for select using (
  workspace_id = auth_workspace() and auth_can_location(location_id) and auth_has_module('patients'));
create policy contacts_insert on contacts for insert with check (
  workspace_id = auth_workspace() and auth_can_location(location_id) and auth_has_module('patients'));
create policy contacts_update on contacts for update using (
  workspace_id = auth_workspace() and auth_can_location(location_id) and auth_has_module('patients'))
  with check (workspace_id = auth_workspace() and auth_can_location(location_id));
-- no delete policy => deletes denied (archive instead)

create policy opp_rw on opportunities for all using (
  workspace_id = auth_workspace() and auth_can_location(location_id) and auth_has_module('patients'))
  with check (workspace_id = auth_workspace() and auth_can_location(location_id));

create policy pe_rw on pipeline_entries for all using (
  workspace_id = auth_workspace() and auth_has_module('patients')
  and exists (select 1 from opportunities o where o.id = pipeline_entries.opportunity_id
              and o.workspace_id = pipeline_entries.workspace_id and auth_can_location(o.location_id)))
  with check (workspace_id = auth_workspace());

create policy tasks_select on tasks for select using (
  workspace_id = auth_workspace() and auth_can_location(location_id));
create policy tasks_insert on tasks for insert with check (
  workspace_id = auth_workspace() and auth_can_location(location_id));
create policy tasks_update on tasks for update using (
  workspace_id = auth_workspace() and auth_can_location(location_id))
  with check (workspace_id = auth_workspace() and auth_can_location(location_id));

-- activities: read in scope, insert only, NO update/delete => append-only
create policy act_select on activities for select using (
  workspace_id = auth_workspace() and (location_id is null or auth_can_location(location_id)));
-- Insert must be in-scope, in an allowed location, and attributed to the caller
-- (finding M1: prevents forged actor/location poisoning the append-only log).
create policy act_insert on activities for insert with check (
  workspace_id = auth_workspace()
  and (location_id is null or auth_can_location(location_id))
  and (actor_id is null or actor_id = auth.uid()));

create policy idem_rw on idempotency_keys for all using (
  workspace_id = auth_workspace() and created_by = auth.uid())
  with check (workspace_id = auth_workspace() and created_by = auth.uid());

create policy audit_select on audit_logs for select using (
  workspace_id = auth_workspace() and auth_has_module('settings'));
-- no user write policy => only service role writes audit_logs

create policy wm_select on workspace_memberships for select using (
  workspace_id = auth_workspace() and (user_id = auth.uid() or auth_has_module('settings')));
create policy wm_write on workspace_memberships for all using (
  workspace_id = auth_workspace() and auth_has_module('settings'))
  with check (workspace_id = auth_workspace() and auth_has_module('settings'));

-- Reference tables: readable only within the caller's tenant (finding S5).
alter table workspaces      enable row level security;
alter table locations       enable row level security;
alter table pipelines       enable row level security;
alter table pipeline_stages enable row level security;
create policy ws_select  on workspaces      for select using (id = auth_workspace());
create policy loc_select on locations       for select using (workspace_id = auth_workspace());
create policy pl_select  on pipelines       for select using (workspace_id = auth_workspace());
create policy pls_select on pipeline_stages for select using (workspace_id = auth_workspace());

-- Global reference data (finding C1). With auto_expose_new_tables=true every
-- public table is reachable by the anon/authenticated Data API roles, so RLS
-- must be ON explicitly. roles is global reference data read by
-- auth_has_module(): authenticated may READ, nobody may write via the API
-- (writes are migration/service-role only => no privilege escalation).
alter table roles enable row level security;
create policy roles_select on roles for select to authenticated using (true);
-- no insert/update/delete policy => all API writes denied.

-- workspace_branding (finding H1): tenant-scoped read; writes gated on the
-- settings module so branding cannot be read or defaced across tenants.
alter table workspace_branding enable row level security;
create policy brand_select on workspace_branding for select using (
  workspace_id = auth_workspace());
create policy brand_write on workspace_branding for all using (
  workspace_id = auth_workspace() and auth_has_module('settings'))
  with check (workspace_id = auth_workspace() and auth_has_module('settings'));

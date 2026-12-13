-- ============================================================================
-- SX — PROPOSED Row Level Security (REVIEW ARTIFACT ONLY — *** DO NOT APPLY ***)
-- Enforces tenant -> location -> role scoping from the AUTHENTICATED session,
-- never from client-supplied ids (defeats forged-tenant-id). For qualified-
-- engineer review. Apply only LOCALLY after approval. (2026-12-13)
--
-- DESIGN RULES (findings S3/S4): scope derives ONLY from the JWT/memberships.
-- The service/secret key bypasses RLS and is confined to reviewed server jobs.
-- ============================================================================

-- ── Scope helpers: derive from auth.uid(), NOT from request payload ──────────
create or replace function auth_workspace() returns uuid
language sql stable security definer set search_path = public as $$
  select m.workspace_id
  from workspace_memberships m
  where m.user_id = auth.uid()
  limit 1;              -- single active workspace per session (claim-pinned in practice)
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
    select 1
    from workspace_memberships m
    join roles r on r.key = m.role_key
    where m.user_id = auth.uid()
      and m.workspace_id = auth_workspace()
      and ('*' = any(r.modules) or mod = any(r.modules))
  );
$$;

-- ── Enable RLS everywhere tenant-scoped ──────────────────────────────────────
alter table contacts            enable row level security;
alter table opportunities       enable row level security;
alter table pipeline_entries    enable row level security;
alter table tasks               enable row level security;
alter table activities          enable row level security;
alter table idempotency_keys    enable row level security;
alter table audit_logs          enable row level security;
alter table workspace_memberships enable row level security;

-- ── contacts: tenant + location + module('patients') ─────────────────────────
create policy contacts_select on contacts for select using (
  workspace_id = auth_workspace() and auth_can_location(location_id) and auth_has_module('patients')
);
create policy contacts_insert on contacts for insert with check (
  workspace_id = auth_workspace() and auth_can_location(location_id) and auth_has_module('patients')
);
create policy contacts_update on contacts for update using (
  workspace_id = auth_workspace() and auth_can_location(location_id) and auth_has_module('patients')
) with check (
  workspace_id = auth_workspace() and auth_can_location(location_id)
);
-- No DELETE policy => deletes denied; use archived = true.

-- ── opportunities / pipeline_entries: inherit tenant+location via parent ─────
create policy opp_rw on opportunities for all using (
  workspace_id = auth_workspace() and auth_can_location(location_id) and auth_has_module('patients')
) with check (
  workspace_id = auth_workspace() and auth_can_location(location_id)
);

create policy pe_rw on pipeline_entries for all using (
  workspace_id = auth_workspace()
  and auth_has_module('patients')
  and exists (select 1 from opportunities o
              where o.id = pipeline_entries.opportunity_id
                and o.workspace_id = pipeline_entries.workspace_id
                and auth_can_location(o.location_id))
) with check (
  workspace_id = auth_workspace()
);

-- ── tasks ────────────────────────────────────────────────────────────────────
create policy tasks_select on tasks for select using (
  workspace_id = auth_workspace() and auth_can_location(location_id)
);
create policy tasks_insert on tasks for insert with check (
  workspace_id = auth_workspace() and auth_can_location(location_id)
);
create policy tasks_update on tasks for update using (
  workspace_id = auth_workspace() and auth_can_location(location_id)
) with check (
  workspace_id = auth_workspace() and auth_can_location(location_id)
);

-- ── activities: readable in scope; INSERT only; NO update/delete (append-only)
create policy act_select on activities for select using (
  workspace_id = auth_workspace()
  and (location_id is null or auth_can_location(location_id))
);
create policy act_insert on activities for insert with check (
  workspace_id = auth_workspace()
);
-- No UPDATE/DELETE policies => append-only for all non-service roles.

-- ── idempotency_keys: owner-scoped ───────────────────────────────────────────
create policy idem_rw on idempotency_keys for all using (
  workspace_id = auth_workspace() and created_by = auth.uid()
) with check (
  workspace_id = auth_workspace() and created_by = auth.uid()
);

-- ── audit_logs: admin read only; writes via service role (bypasses RLS) ──────
create policy audit_select on audit_logs for select using (
  workspace_id = auth_workspace() and auth_has_module('settings')
);
-- No INSERT/UPDATE/DELETE policy for user roles => only service role writes.

-- ── workspace_memberships: self + admins read; admin write ───────────────────
create policy wm_select on workspace_memberships for select using (
  workspace_id = auth_workspace() and (user_id = auth.uid() or auth_has_module('settings'))
);
create policy wm_write on workspace_memberships for all using (
  workspace_id = auth_workspace() and auth_has_module('settings')
) with check (
  workspace_id = auth_workspace() and auth_has_module('settings')
);

-- NOTE: negative tests (must DENY) — cross-tenant select/insert, forged
-- workspace_id in payload, cross-location, role-without-module, ordinary-user
-- UPDATE/DELETE on activities/audit_logs, cross-tenant realtime subscribe.

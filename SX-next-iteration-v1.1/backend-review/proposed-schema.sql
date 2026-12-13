-- ============================================================================
-- SX — PROPOSED schema (REVIEW ARTIFACT ONLY — *** DO NOT APPLY ***)
-- Smallest sufficient next phase: tenancy spine + inquiry-intake slice.
-- Not a migration. For qualified-engineer review. Apply only LOCALLY after
-- approval. Synthetic data only. (SX-14-ITER-002, 2026-12-13)
-- ============================================================================

-- ── Tenancy spine ───────────────────────────────────────────────────────────
create table workspaces (                       -- tenant
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  created_at    timestamptz not null default now()
);

create table workspace_branding (              -- white-label, per tenant
  workspace_id  uuid primary key references workspaces(id) on delete cascade,
  tokens        jsonb not null default '{}'::jsonb         -- SX brand tokens
);

create table locations (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  name          text not null,
  unique (workspace_id, id)                     -- for tenant-consistent FKs
);

create table roles (
  key           text primary key,              -- front_office, office_manager, ...
  modules       text[] not null                -- '*' modeled as a sentinel row
);

create table workspace_memberships (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  user_id       uuid not null,                 -- = auth.users.id (Supabase Auth)
  role_key      text not null references roles(key),
  location_ids  uuid[] not null default '{}',  -- permitted locations; empty+allLocations role = all
  all_locations boolean not null default false,
  unique (workspace_id, user_id)
);

-- ── Domain: inquiry-intake slice (relational per ADR-R0-06 / SX-07) ──────────
create table contacts (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references workspaces(id) on delete cascade,
  location_id      uuid not null,
  type             text not null default 'inquiry'
                     check (type in ('inquiry','patient')),   -- never auto 'patient'
  first_name       text not null,
  last_name        text not null,
  phone            text,
  email            text,
  source           text not null,
  source_provenance text not null default 'unknown'
                     check (source_provenance in ('reported','unknown','verified')),
  consent          text not null default 'unknown'
                     check (consent in ('opted_in','opted_out','unknown')), -- unknown != opt-in
  archived         boolean not null default false,
  created_by       uuid,
  created_at       timestamptz not null default now(),
  foreign key (workspace_id, location_id) references locations (workspace_id, id),
  check ((phone is not null) or (email is not null))          -- >= one contact method
);

create table pipelines (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  name          text not null
);

create table pipeline_stages (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  pipeline_id   uuid not null references pipelines(id) on delete cascade,
  key           text not null,                 -- new, attempted, contacted, ...
  position      int  not null,
  unique (pipeline_id, key)
);

create table opportunities (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  location_id   uuid not null,
  contact_id    uuid not null references contacts(id) on delete cascade,
  confidence    numeric(3,2) not null default 0.40,
  outcome       text,                          -- null until reconciled; never inferred
  created_at    timestamptz not null default now(),
  foreign key (workspace_id, location_id) references locations (workspace_id, id)
);

create table pipeline_entries (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  pipeline_id   uuid not null references pipelines(id),
  stage_id      uuid not null references pipeline_stages(id),  -- current stage
  updated_at    timestamptz not null default now(),
  version       int not null default 0          -- optimistic concurrency
);

create table tasks (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  location_id   uuid not null,
  contact_id    uuid references contacts(id) on delete cascade,
  title         text not null,
  status        text not null default 'open' check (status in ('open','done')),
  assignee_id   uuid,
  due_at        timestamptz,
  created_at    timestamptz not null default now(),
  foreign key (workspace_id, location_id) references locations (workspace_id, id)
);

-- Append-only business timeline (incl. stage history: from/to/actor/time).
create table activities (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  location_id   uuid,
  contact_id    uuid references contacts(id) on delete cascade,
  kind          text not null,                 -- created, stage_change, note, ...
  actor_id      uuid,
  summary       text not null,
  detail        text,                          -- e.g. "New inquiry -> Contacted"
  created_at    timestamptz not null default now()
  -- NO update/delete grants to non-service roles (enforced in RLS).
);

-- Idempotency ledger for the atomic intake RPC.
create table idempotency_keys (
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  key           uuid not null,
  created_by    uuid,
  result_ref    uuid,                          -- the contact/opportunity produced
  created_at    timestamptz not null default now(),
  primary key (workspace_id, key)              -- dedupe: same key -> one record
);

-- Security/admin history.
create table audit_logs (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  actor_id      uuid,
  action        text not null,
  target        text,
  at            timestamptz not null default now()
);

-- Suggested indexes (frequently filtered): contacts(workspace_id, location_id),
-- opportunities(contact_id), pipeline_entries(opportunity_id),
-- tasks(workspace_id, location_id, status), activities(contact_id, created_at).

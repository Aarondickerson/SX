-- SX inquiry-intake slice — schema (tenancy spine + domain).
-- Local/synthetic only. Apply via `supabase db reset` (local) — NOT remote.
-- Approved design: SX-next-iteration-v1.1/backend-review (engineer-approved 2026-12-13).
-- gen_random_uuid() is Postgres core (PG13+) — no pgcrypto needed.

-- ── Tenancy spine ───────────────────────────────────────────────────────────
create table if not exists workspaces (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_at timestamptz not null default now()
);

create table if not exists workspace_branding (
  workspace_id uuid primary key references workspaces(id) on delete cascade,
  tokens       jsonb not null default '{}'::jsonb
);

create table if not exists locations (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name         text not null,
  unique (workspace_id, id)
);

create table if not exists roles (
  key     text primary key,
  modules text[] not null              -- '*' sentinel = all modules
);

create table if not exists workspace_memberships (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  user_id       uuid not null,         -- = auth.users.id on Supabase
  role_key      text not null references roles(key),
  location_ids  uuid[] not null default '{}',
  all_locations boolean not null default false,
  unique (workspace_id, user_id)
);

-- ── Domain: inquiry-intake slice (relational per ADR-R0-06 / SX-07) ──────────
create table if not exists contacts (
  id                uuid primary key default gen_random_uuid(),
  workspace_id      uuid not null references workspaces(id) on delete cascade,
  location_id       uuid not null,
  type              text not null default 'inquiry' check (type in ('inquiry','patient')),
  first_name        text not null,
  last_name         text not null,
  phone             text,
  email             text,
  source            text not null,
  source_provenance text not null default 'unknown'
                      check (source_provenance in ('reported','unknown','verified')),
  consent           text not null default 'unknown'
                      check (consent in ('opted_in','opted_out','unknown')),
  archived          boolean not null default false,
  created_by        uuid,
  created_at        timestamptz not null default now(),
  foreign key (workspace_id, location_id) references locations (workspace_id, id),
  check ((phone is not null) or (email is not null))
);

create table if not exists pipelines (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name         text not null
);

create table if not exists pipeline_stages (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  pipeline_id  uuid not null references pipelines(id) on delete cascade,
  key          text not null,
  position     int  not null,
  unique (pipeline_id, key)
);

create table if not exists opportunities (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  location_id  uuid not null,
  contact_id   uuid not null references contacts(id) on delete cascade,
  confidence   numeric(3,2) not null default 0.40,
  outcome      text,                    -- null until reconciled; never inferred
  created_at   timestamptz not null default now(),
  foreign key (workspace_id, location_id) references locations (workspace_id, id)
);

create table if not exists pipeline_entries (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references workspaces(id) on delete cascade,
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  pipeline_id    uuid not null references pipelines(id),
  stage_id       uuid not null references pipeline_stages(id),
  updated_at     timestamptz not null default now(),
  version        int not null default 0
);

create table if not exists tasks (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  location_id  uuid not null,
  contact_id   uuid references contacts(id) on delete cascade,
  title        text not null,
  status       text not null default 'open' check (status in ('open','done')),
  assignee_id  uuid,
  due_at       timestamptz,
  created_at   timestamptz not null default now(),
  foreign key (workspace_id, location_id) references locations (workspace_id, id)
);

create table if not exists activities (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  location_id  uuid,
  contact_id   uuid references contacts(id) on delete cascade,
  kind         text not null,
  actor_id     uuid,
  summary      text not null,
  detail       text,
  created_at   timestamptz not null default now()
);

create table if not exists idempotency_keys (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  key          uuid not null,
  created_by   uuid,
  result_ref   uuid,
  created_at   timestamptz not null default now(),
  primary key (workspace_id, key)
);

create table if not exists audit_logs (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  actor_id     uuid,
  action       text not null,
  target       text,
  at           timestamptz not null default now()
);

create index if not exists idx_contacts_ws_loc on contacts (workspace_id, location_id);
create index if not exists idx_opps_contact on opportunities (contact_id);
create index if not exists idx_pe_opp on pipeline_entries (opportunity_id);
create index if not exists idx_tasks_ws_loc_status on tasks (workspace_id, location_id, status);
create index if not exists idx_act_contact_time on activities (contact_id, created_at);

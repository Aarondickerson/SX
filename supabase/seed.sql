-- SX — SYNTHETIC seed (local/dev only; no real data). 3 tenants.
-- Fixed UUIDs so tests can reference cross-tenant rows.

-- Reference roles (global).
insert into roles (key, modules) values
  ('front_office',   array['home','patients','schedule','inbox','smile','support']),
  ('office_manager', array['home','patients','schedule','inbox','smile','growth','performance','settings','support']),
  ('leadership',     array['*']),
  ('clinician',      array['home','patients','schedule','smile']),
  ('marketing',      array['home','growth','performance']),
  ('workspace_admin',array['*']),
  ('sx_support',     array['home','settings','support'])
on conflict (key) do nothing;

-- Tenants
insert into workspaces (id, name) values
  ('a0000000-0000-0000-0000-000000000000', 'Woodlands Family Dental'),
  ('b0000000-0000-0000-0000-000000000000', 'Bright Smile Dental'),
  ('c0000000-0000-0000-0000-000000000000', 'Northwind Services');

-- Locations
insert into locations (id, workspace_id, name) values
  ('a1000000-0000-0000-0000-000000000000','a0000000-0000-0000-0000-000000000000','Creekside'),
  ('a2000000-0000-0000-0000-000000000000','a0000000-0000-0000-0000-000000000000','Research Forest'),
  ('b1000000-0000-0000-0000-000000000000','b0000000-0000-0000-0000-000000000000','Downtown'),
  ('c1000000-0000-0000-0000-000000000000','c0000000-0000-0000-0000-000000000000','HQ');

-- Users (= auth.users ids) via memberships
insert into workspace_memberships (workspace_id, user_id, role_key, location_ids, all_locations) values
  -- Tenant A
  ('a0000000-0000-0000-0000-000000000000','aaaa0001-0000-0000-0000-000000000000','workspace_admin', array[]::uuid[], true),
  ('a0000000-0000-0000-0000-000000000000','aaaa0002-0000-0000-0000-000000000000','front_office', array['a1000000-0000-0000-0000-000000000000']::uuid[], false),
  ('a0000000-0000-0000-0000-000000000000','aaaa0003-0000-0000-0000-000000000000','marketing', array[]::uuid[], false),
  -- Tenant B
  ('b0000000-0000-0000-0000-000000000000','bbbb0001-0000-0000-0000-000000000000','front_office', array['b1000000-0000-0000-0000-000000000000']::uuid[], false),
  -- Tenant C
  ('c0000000-0000-0000-0000-000000000000','cccc0001-0000-0000-0000-000000000000','workspace_admin', array[]::uuid[], true);

-- Pipelines + stages (per tenant)
insert into pipelines (id, workspace_id, name) values
  ('a0000000-0000-0000-0000-0000000000f1','a0000000-0000-0000-0000-000000000000','Acquisition'),
  ('b0000000-0000-0000-0000-0000000000f1','b0000000-0000-0000-0000-000000000000','Acquisition');

insert into pipeline_stages (workspace_id, pipeline_id, key, position)
select p.workspace_id, p.id, s.key, s.position
from pipelines p
cross join (values
  ('new',1),('attempted',2),('contacted',3),('consult_booked',4),
  ('attended',5),('treatment_decision',6),('closed',7)
) as s(key, position);

-- Seed one contact + opportunity + pipeline_entry per tenant (A, B) for isolation tests.
insert into contacts (id, workspace_id, location_id, type, first_name, last_name, phone, email, source, consent) values
  ('a0000000-0000-0000-0000-0000000000c1','a0000000-0000-0000-0000-000000000000','a1000000-0000-0000-0000-000000000000','inquiry','Ada','Alpha','555-0001',null,'web_form','opted_in'),
  ('b0000000-0000-0000-0000-0000000000c1','b0000000-0000-0000-0000-000000000000','b1000000-0000-0000-0000-000000000000','inquiry','Bob','Beta',null,'bob@example.com','phone','unknown');

insert into opportunities (id, workspace_id, location_id, contact_id) values
  ('a0000000-0000-0000-0000-0000000000e1','a0000000-0000-0000-0000-000000000000','a1000000-0000-0000-0000-000000000000','a0000000-0000-0000-0000-0000000000c1'),
  ('b0000000-0000-0000-0000-0000000000e1','b0000000-0000-0000-0000-000000000000','b1000000-0000-0000-0000-000000000000','b0000000-0000-0000-0000-0000000000c1');

insert into pipeline_entries (id, workspace_id, opportunity_id, pipeline_id, stage_id)
select 'a0000000-0000-0000-0000-0000000000d1','a0000000-0000-0000-0000-000000000000','a0000000-0000-0000-0000-0000000000e1','a0000000-0000-0000-0000-0000000000f1', s.id
from pipeline_stages s where s.pipeline_id='a0000000-0000-0000-0000-0000000000f1' and s.key='new';

-- Tasks + activities (U01/U02 read-model + isolation fixtures). Synthetic only.
insert into tasks (id, workspace_id, location_id, contact_id, title, kind, status, assignee_id, due_at, created_at) values
  ('a0000000-0000-0000-0000-0000000000b1','a0000000-0000-0000-0000-000000000000','a1000000-0000-0000-0000-000000000000','a0000000-0000-0000-0000-0000000000c1','Call Ada back','call','open','aaaa0002-0000-0000-0000-000000000000', now() + interval '1 day', now()),
  ('b0000000-0000-0000-0000-0000000000b1','b0000000-0000-0000-0000-000000000000','b1000000-0000-0000-0000-000000000000','b0000000-0000-0000-0000-0000000000c1','Email Bob','message','open','bbbb0001-0000-0000-0000-000000000000', now() + interval '2 days', now());

insert into activities (id, workspace_id, location_id, contact_id, kind, actor_id, summary, detail, created_at) values
  ('a0000000-0000-0000-0000-0000000000a1','a0000000-0000-0000-0000-000000000000','a1000000-0000-0000-0000-000000000000','a0000000-0000-0000-0000-0000000000c1','task_created','aaaa0002-0000-0000-0000-000000000000','Task created: Call Ada back',null, now()),
  ('b0000000-0000-0000-0000-0000000000a1','b0000000-0000-0000-0000-000000000000','b1000000-0000-0000-0000-000000000000','b0000000-0000-0000-0000-0000000000c1','task_created','bbbb0001-0000-0000-0000-000000000000','Task created: Email Bob',null, now());

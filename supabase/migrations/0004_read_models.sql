-- SX inquiry-intake slice — read model for the data adapter (Task 1.4).
-- contact_pipeline joins a contact to its opportunity + current pipeline stage.
-- security_invoker = true => the underlying tables' RLS is evaluated as the
-- CALLER, so the view cannot widen a user's tenant/location/role scope.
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
  pe.updated_at   as updated_at
from contacts c
left join opportunities   o  on o.contact_id = c.id and o.workspace_id = c.workspace_id
left join pipeline_entries pe on pe.opportunity_id = o.id and pe.workspace_id = c.workspace_id
left join pipeline_stages  ps on ps.id = pe.stage_id;

grant select on contact_pipeline to authenticated;

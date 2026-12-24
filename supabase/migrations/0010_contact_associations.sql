-- SX — inquiry ↔ person ASSOCIATION (U02, SX-DESIGN-MERGE-001, SIXTH-642).
-- Additive, non-destructive. Association links a new inquiry to an existing
-- person. It is reversible, keeps BOTH contact rows untouched, and is NOT a
-- merge: nothing here updates, archives or deletes a contact. Full record merge
-- (SIXTH-650) is a separate flow, deferred behind its own ADR.
-- Writes go only through the SECURITY DEFINER RPCs below (same pattern as
-- add_note / create_task): private.* authz re-checks, idempotent, least-privilege.
-- Local/synthetic only — apply via `supabase db reset`, never remote.

create table if not exists contact_associations (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  inquiry_id   uuid not null references contacts(id) on delete cascade,
  person_id    uuid not null references contacts(id) on delete cascade,
  created_by   uuid,
  created_at   timestamptz not null default now(),
  -- Unlinking is a soft end, so the history of a link survives its removal.
  unlinked_at  timestamptz,
  unlinked_by  uuid,
  check (inquiry_id <> person_id)
);

-- At most one live link per pair; a removed link can be re-made.
create unique index if not exists uq_contact_assoc_live
  on contact_associations (inquiry_id, person_id) where unlinked_at is null;
create index if not exists idx_contact_assoc_person on contact_associations (person_id);

alter table contact_associations enable row level security;

-- Read only when the caller can read BOTH records (the contacts subqueries are
-- themselves filtered by contacts RLS for the invoking role). No insert /
-- update / delete policy: API writes are denied; the RPCs are the only path.
create policy assoc_select on contact_associations for select to authenticated using (
  workspace_id = private.auth_workspace()
  and private.auth_has_module('patients')
  and exists (select 1 from contacts c where c.id = inquiry_id)
  and exists (select 1 from contacts c where c.id = person_id)
);

revoke all on contact_associations from anon, public;
grant select on contact_associations to authenticated;

-- Link an inquiry to an existing person, atomically + idempotently. Returns the
-- association id. Re-linking a pair that is already live returns that link.
create or replace function associate_contact(
  p_key     uuid,
  p_inquiry uuid,
  p_person  uuid
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_ws        uuid := private.auth_workspace();
  v_existing  uuid;
  v_inq_loc   uuid;
  v_inq_type  text;
  v_per_loc   uuid;
  v_per_name  text;
  v_assoc     uuid;
begin
  if v_ws is null then
    raise exception 'no_workspace' using errcode = '42501';
  end if;
  if not private.auth_has_module('patients') then
    raise exception 'module_denied' using errcode = '42501';
  end if;
  if p_inquiry = p_person then
    raise exception 'invalid_self_link' using errcode = '23514';
  end if;

  select location_id, type into v_inq_loc, v_inq_type from contacts
  where id = p_inquiry and workspace_id = v_ws;
  select location_id, trim(first_name || ' ' || last_name) into v_per_loc, v_per_name from contacts
  where id = p_person and workspace_id = v_ws;
  if v_inq_loc is null or v_per_loc is null then
    raise exception 'not_found_or_denied' using errcode = '42501';
  end if;
  if not private.auth_can_location(v_inq_loc) or not private.auth_can_location(v_per_loc) then
    raise exception 'location_denied' using errcode = '42501';
  end if;
  if v_inq_type <> 'inquiry' then
    raise exception 'invalid_not_inquiry' using errcode = '23514';
  end if;

  select result_ref into v_existing
  from idempotency_keys where workspace_id = v_ws and key = p_key;
  if v_existing is not null then
    return v_existing;
  end if;

  select id into v_assoc from contact_associations
  where workspace_id = v_ws and inquiry_id = p_inquiry and person_id = p_person and unlinked_at is null;

  if v_assoc is null then
    insert into contact_associations (workspace_id, inquiry_id, person_id, created_by)
    values (v_ws, p_inquiry, p_person, auth.uid())
    returning id into v_assoc;

    insert into activities (workspace_id, location_id, contact_id, kind, actor_id, summary, detail)
    values
      (v_ws, v_inq_loc, p_inquiry, 'association', auth.uid(),
       'Linked to ' || v_per_name, 'Associated, not merged'),
      (v_ws, v_per_loc, p_person, 'association', auth.uid(),
       'Linked to an inquiry', 'Associated, not merged');
  end if;

  insert into idempotency_keys (workspace_id, key, created_by, result_ref)
  values (v_ws, p_key, auth.uid(), v_assoc);

  return v_assoc;
end;
$$;

-- Remove a link. Idempotent: unlinking an already-removed link is a no-op.
-- Neither contact row is touched.
create or replace function unlink_association(p_association uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ws       uuid := private.auth_workspace();
  v_inquiry  uuid;
  v_person   uuid;
  v_unlinked timestamptz;
  v_inq_loc  uuid;
  v_per_loc  uuid;
begin
  if v_ws is null then
    raise exception 'no_workspace' using errcode = '42501';
  end if;
  if not private.auth_has_module('patients') then
    raise exception 'module_denied' using errcode = '42501';
  end if;

  select inquiry_id, person_id, unlinked_at into v_inquiry, v_person, v_unlinked
  from contact_associations where id = p_association and workspace_id = v_ws;
  if v_inquiry is null then
    raise exception 'not_found_or_denied' using errcode = '42501';
  end if;

  select location_id into v_inq_loc from contacts where id = v_inquiry;
  select location_id into v_per_loc from contacts where id = v_person;
  if not private.auth_can_location(v_inq_loc) or not private.auth_can_location(v_per_loc) then
    raise exception 'location_denied' using errcode = '42501';
  end if;

  if v_unlinked is not null then
    return;
  end if;

  update contact_associations
    set unlinked_at = now(), unlinked_by = auth.uid()
  where id = p_association and workspace_id = v_ws;

  insert into activities (workspace_id, location_id, contact_id, kind, actor_id, summary, detail)
  values
    (v_ws, v_inq_loc, v_inquiry, 'association', auth.uid(), 'Link removed', 'Both records kept'),
    (v_ws, v_per_loc, v_person, 'association', auth.uid(), 'Link removed', 'Both records kept');
end;
$$;

revoke all on function associate_contact(uuid, uuid, uuid) from public, anon;
grant execute on function associate_contact(uuid, uuid, uuid) to authenticated;
revoke all on function unlink_association(uuid) from public, anon;
grant execute on function unlink_association(uuid) to authenticated;

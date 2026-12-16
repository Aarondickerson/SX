-- SX — server-of-record write path for NOTES (U02, operation E).
-- Additive, non-destructive. Stacks on 0007 (tasks/activity). A note is stored
-- as an append-only activity of kind 'note' (the activities table is the
-- system of record for the record timeline); there is no separate notes table
-- server-side. Mirrors the intake_inquiry / create_task RPC pattern:
-- SECURITY DEFINER, private.* authz re-checks, idempotent, least-privilege.
-- Local/synthetic only — apply via `supabase db reset`, never remote.

-- Append a note to a contact's timeline, atomically + idempotently. Location is
-- derived from the contact (authoritative, proves in-tenant). Returns the new
-- activity id.
create or replace function add_note(
  p_key     uuid,
  p_contact uuid,
  p_body    text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_ws       uuid := private.auth_workspace();
  v_existing uuid;
  v_loc      uuid;
  v_activity uuid;
begin
  if v_ws is null then
    raise exception 'no_workspace' using errcode = '42501';
  end if;

  -- A note on a patient record is a patient-record action: require the module.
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

  -- Server-side validation (authoritative; client check is advisory).
  if coalesce(trim(p_body), '') = '' then
    raise exception 'empty_note' using errcode = '23514';
  end if;

  -- Idempotency: same key -> return the original activity, write nothing.
  select result_ref into v_existing
  from idempotency_keys where workspace_id = v_ws and key = p_key;
  if v_existing is not null then
    return v_existing;
  end if;

  insert into activities (workspace_id, location_id, contact_id, kind, actor_id, summary, detail)
  values (v_ws, v_loc, p_contact, 'note', auth.uid(), 'Note added', trim(p_body))
  returning id into v_activity;

  insert into idempotency_keys (workspace_id, key, created_by, result_ref)
  values (v_ws, p_key, auth.uid(), v_activity);

  return v_activity;
end;
$$;

-- Least-privilege EXECUTE: revoke from anon/public, grant to authenticated.
revoke all on function add_note(uuid, uuid, text) from public, anon;
grant execute on function add_note(uuid, uuid, text) to authenticated;

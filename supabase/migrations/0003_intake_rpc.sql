-- SX inquiry-intake slice — server-authoritative RPCs.
-- security definer: runs with definer rights and derives tenant scope from
-- auth_workspace()/auth.uid() (never from a client-supplied workspace id).

-- Atomic, idempotent inquiry intake: contact + opportunity + pipeline_entry
-- (+ optional task) + creation activity, keyed by a client idempotency key.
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
  v_ws       uuid := auth_workspace();
  v_existing uuid;
  v_contact  uuid;
  v_opp      uuid;
  v_pipeline uuid;
  v_stage    uuid;
begin
  if v_ws is null then
    raise exception 'no_workspace' using errcode = '42501';
  end if;

  -- Authorization (finding H2): security definer bypasses RLS, so the RPC must
  -- re-check the same module + location gates the table policies enforce.
  if not auth_has_module('patients') then
    raise exception 'module_denied' using errcode = '42501';
  end if;
  if not auth_can_location(p_location) then
    raise exception 'location_denied' using errcode = '42501';
  end if;

  -- Server-side validation (authoritative; client Zod is advisory).
  if coalesce(trim(p_first),'') = '' or coalesce(trim(p_last),'') = '' then
    raise exception 'missing_name' using errcode = '23514';
  end if;
  if p_phone is null and p_email is null then
    raise exception 'missing_contact_method' using errcode = '23514';
  end if;
  if p_consent not in ('opted_in','opted_out','unknown') then
    raise exception 'invalid_consent' using errcode = '23514';
  end if;

  -- Idempotency: same key -> return the original result, write nothing.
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

-- Keyboard/drag stage move: records append-only history; never infers outcome.
create or replace function move_stage(p_entry uuid, p_to_stage_key text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ws     uuid := auth_workspace();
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

  -- Authorization (finding H3): re-check module + location gates (definer
  -- rights bypass RLS, so the RPC cannot rely on pe_rw/opp_rw here).
  if not auth_has_module('patients') then
    raise exception 'module_denied' using errcode = '42501';
  end if;
  if not auth_can_location(v_loc) then
    raise exception 'location_denied' using errcode = '42501';
  end if;

  select id into v_to from pipeline_stages
  where pipeline_id = v_pipeline and key = p_to_stage_key;
  if v_to is null then raise exception 'bad_stage'; end if;

  update pipeline_entries
    set stage_id = v_to, updated_at = now(), version = version + 1
  where id = p_entry and workspace_id = v_ws;

  -- Append-only history. Outcome (booked/attended) is NOT set here.
  insert into activities (workspace_id, location_id, contact_id, kind, actor_id, summary, detail)
  values (v_ws, v_loc, v_contact, 'stage_change', auth.uid(),
          'Stage changed', v_from || ' -> ' || p_to_stage_key);
end;
$$;

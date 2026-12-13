import { describe, it, expect } from 'vitest';
import {
  intakeInquiry,
  moveStage,
  listContacts,
  PermissionError,
  ValidationError,
  BackendError,
} from './adapter';
import type { BackendClient, PostgrestError, PostgrestResponse, SelectBuilder } from './client';
import type { NewInquiryInput } from '../actions';
import type { ContactWithPipelineRow } from './types';

const input: NewInquiryInput = {
  locationId: 'loc1',
  firstName: 'New',
  lastName: 'Lead',
  phone: '555-9',
  email: '',
  source: 'web_form',
  consent: 'opted_in',
};

/** Minimal fake BackendClient driven by scripted responses. */
function fakeClient(opts: {
  rpc?: (fn: string, args?: Record<string, unknown>) => PostgrestResponse<unknown>;
  rows?: ContactWithPipelineRow[];
  readError?: PostgrestError;
}): { client: BackendClient; calls: { fn: string; args?: Record<string, unknown> }[] } {
  const calls: { fn: string; args?: Record<string, unknown> }[] = [];
  const client: BackendClient = {
    rpc<T>(fn: string, args?: Record<string, unknown>) {
      calls.push({ fn, args });
      const res = opts.rpc ? opts.rpc(fn, args) : { data: null, error: null };
      return Promise.resolve(res as PostgrestResponse<T>);
    },
    from() {
      const builder = {
        eq: () => builder,
        order: () => builder,
        then: (resolve: (r: PostgrestResponse<ContactWithPipelineRow[]>) => unknown) =>
          resolve({ data: opts.rows ?? null, error: opts.readError ?? null }),
      } as unknown as SelectBuilder<ContactWithPipelineRow>;
      return { select: <T>() => builder as unknown as SelectBuilder<T> };
    },
  };
  return { client, calls };
}

describe('intakeInquiry', () => {
  it('calls the intake_inquiry RPC with the idempotency key and returns the id', async () => {
    const { client, calls } = fakeClient({ rpc: () => ({ data: 'contact-123', error: null }) });
    const id = await intakeInquiry(input, 'idem-key-1', client);
    expect(id).toBe('contact-123');
    expect(calls[0].fn).toBe('intake_inquiry');
    expect(calls[0].args).toMatchObject({ p_key: 'idem-key-1', p_location: 'loc1' });
  });

  it('maps a module/location/session denial to PermissionError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: { message: 'module_denied', code: '42501' } }) });
    await expect(intakeInquiry(input, 'k', client)).rejects.toBeInstanceOf(PermissionError);
  });

  it('maps a server validation failure to ValidationError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: { message: 'missing_contact_method', code: '23514' } }) });
    await expect(intakeInquiry(input, 'k', client)).rejects.toBeInstanceOf(ValidationError);
  });

  it('treats a missing id (no error) as a BackendError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: null }) });
    await expect(intakeInquiry(input, 'k', client)).rejects.toBeInstanceOf(BackendError);
  });
});

describe('moveStage', () => {
  it('calls move_stage with the entry id and target stage', async () => {
    const { client, calls } = fakeClient({ rpc: () => ({ data: null, error: null }) });
    await moveStage('pe-1', 'contacted', client);
    expect(calls[0].fn).toBe('move_stage');
    expect(calls[0].args).toEqual({ p_entry: 'pe-1', p_to_stage_key: 'contacted' });
  });

  it('maps a bad stage to ValidationError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: { message: 'bad_stage' } }) });
    await expect(moveStage('pe-1', 'contacted', client)).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('listContacts', () => {
  it('maps returned rows to domain Contacts', async () => {
    const rows: ContactWithPipelineRow[] = [
      {
        id: 'c1', workspace_id: 'w1', location_id: 'loc1', type: 'inquiry',
        first_name: 'Ada', last_name: 'Alpha', phone: '555', email: null,
        source: 'web_form', source_provenance: 'reported', consent: 'opted_in',
        archived: false, created_by: 'u1', created_at: '2026-01-01T00:00:00Z',
        confidence: 0.6, stage_key: 'new', pipeline_entry_id: 'pe1', updated_at: null,
      },
    ];
    const { client } = fakeClient({ rows });
    const contacts = await listContacts(client);
    expect(contacts).toHaveLength(1);
    expect(contacts[0]).toMatchObject({ id: 'c1', firstName: 'Ada', stage: 'new', outcome: null });
  });

  it('surfaces a read error as a mapped error', async () => {
    const { client } = fakeClient({ readError: { message: 'permission denied for table', code: '42501' } });
    await expect(listContacts(client)).rejects.toBeInstanceOf(PermissionError);
  });
});

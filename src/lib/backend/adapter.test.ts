import { describe, it, expect } from 'vitest';
import {
  intakeInquiry,
  moveStage,
  listContacts,
  listTasks,
  listActivities,
  createTask,
  setTaskStatus,
  addNote,
  PermissionError,
  ValidationError,
  ConflictError,
  BackendError,
} from './adapter';
import type { BackendClient, PostgrestError, PostgrestResponse, SelectBuilder } from './client';
import type { NewInquiryInput } from '../actions';
import type { ActivityRow, ContactWithPipelineRow, TaskBoardRow } from './types';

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
  it('calls move_stage with the entry id, target stage, and null version by default', async () => {
    const { client, calls } = fakeClient({ rpc: () => ({ data: null, error: null }) });
    await moveStage('pe-1', 'contacted', null, client);
    expect(calls[0].fn).toBe('move_stage');
    expect(calls[0].args).toEqual({
      p_entry: 'pe-1',
      p_to_stage_key: 'contacted',
      p_expected_version: null,
    });
  });

  it('passes the expected version for optimistic concurrency', async () => {
    const { client, calls } = fakeClient({ rpc: () => ({ data: null, error: null }) });
    await moveStage('pe-1', 'contacted', 3, client);
    expect(calls[0].args).toEqual({
      p_entry: 'pe-1',
      p_to_stage_key: 'contacted',
      p_expected_version: 3,
    });
  });

  it('maps a bad stage to ValidationError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: { message: 'bad_stage' } }) });
    await expect(moveStage('pe-1', 'contacted', null, client)).rejects.toBeInstanceOf(ValidationError);
  });

  it('maps a stale-version conflict (errcode 40001) to ConflictError', async () => {
    const { client } = fakeClient({
      rpc: () => ({ data: null, error: { message: 'stale_version', code: '40001' } }),
    });
    await expect(moveStage('pe-1', 'contacted', 1, client)).rejects.toBeInstanceOf(ConflictError);
  });

  it('maps a stale-version conflict by message to ConflictError', async () => {
    const { client } = fakeClient({
      rpc: () => ({ data: null, error: { message: 'stale_version' } }),
    });
    await expect(moveStage('pe-1', 'contacted', 1, client)).rejects.toBeInstanceOf(ConflictError);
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
        pipeline_entry_version: 2,
      },
    ];
    const { client } = fakeClient({ rows });
    const contacts = await listContacts(client);
    expect(contacts).toHaveLength(1);
    expect(contacts[0]).toMatchObject({
      id: 'c1', firstName: 'Ada', stage: 'new', outcome: null, pipelineEntryVersion: 2,
    });
  });

  it('surfaces a read error as a mapped error', async () => {
    const { client } = fakeClient({ readError: { message: 'permission denied for table', code: '42501' } });
    await expect(listContacts(client)).rejects.toBeInstanceOf(PermissionError);
  });
});

/** Fake BackendClient for a single list read of arbitrary rows. */
function fakeReadClient<R>(rows: R[] | null, readError?: PostgrestError): BackendClient {
  return {
    rpc: () => Promise.resolve({ data: null, error: null }),
    from() {
      const builder = {
        eq: () => builder,
        order: () => builder,
        then: (resolve: (r: PostgrestResponse<R[]>) => unknown) =>
          resolve({ data: rows, error: readError ?? null }),
      } as unknown as SelectBuilder<R>;
      return { select: <T>() => builder as unknown as SelectBuilder<T> };
    },
  };
}

describe('listTasks', () => {
  it('maps task_board rows to domain Tasks', async () => {
    const rows: TaskBoardRow[] = [
      {
        id: 't1', workspace_id: 'w1', location_id: 'loc1', contact_id: 'c1',
        title: 'Call Ada', kind: 'call', status: 'open', assignee_id: 'u1',
        due_at: '2026-02-01T00:00:00Z', created_at: '2026-01-01T00:00:00Z',
        completed_at: null, contact_first_name: 'Ada', contact_last_name: 'Alpha',
      },
    ];
    const tasks = await listTasks(fakeReadClient(rows));
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ id: 't1', contactId: 'c1', title: 'Call Ada', kind: 'call', status: 'open' });
  });

  it('surfaces a read error as a mapped error', async () => {
    await expect(
      listTasks(fakeReadClient<TaskBoardRow>(null, { message: 'permission denied', code: '42501' })),
    ).rejects.toBeInstanceOf(PermissionError);
  });
});

describe('listActivities', () => {
  it('maps activity_feed rows to domain Activities', async () => {
    const rows: ActivityRow[] = [
      {
        id: 'a1', workspace_id: 'w1', location_id: 'loc1', contact_id: 'c1',
        kind: 'task_created', actor_id: 'u1', summary: 'Task created: Call Ada',
        detail: null, created_at: '2026-01-01T00:00:00Z',
      },
    ];
    const acts = await listActivities(fakeReadClient(rows));
    expect(acts).toHaveLength(1);
    expect(acts[0]).toMatchObject({ id: 'a1', contactId: 'c1', kind: 'task_created' });
  });
});

describe('createTask', () => {
  it('calls create_task with the idempotency key and returns the id', async () => {
    const { client, calls } = fakeClient({ rpc: () => ({ data: 'task-123', error: null }) });
    const id = await createTask({ contactId: 'c1', title: 'Follow up' }, 'idem-1', client);
    expect(id).toBe('task-123');
    expect(calls[0].fn).toBe('create_task');
    expect(calls[0].args).toMatchObject({ p_key: 'idem-1', p_contact: 'c1', p_title: 'Follow up', p_kind: 'followup' });
  });

  it('maps a module/location denial to PermissionError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: { message: 'module_denied', code: '42501' } }) });
    await expect(createTask({ contactId: 'c1', title: 'x' }, 'k', client)).rejects.toBeInstanceOf(PermissionError);
  });

  it('maps a server validation failure to ValidationError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: { message: 'missing_title', code: '23514' } }) });
    await expect(createTask({ contactId: 'c1', title: '' }, 'k', client)).rejects.toBeInstanceOf(ValidationError);
  });

  it('treats a missing id (no error) as a BackendError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: null }) });
    await expect(createTask({ contactId: 'c1', title: 'x' }, 'k', client)).rejects.toBeInstanceOf(BackendError);
  });
});

describe('setTaskStatus', () => {
  it('calls set_task_status with the task id and done flag', async () => {
    const { client, calls } = fakeClient({ rpc: () => ({ data: null, error: null }) });
    await setTaskStatus('t1', true, client);
    expect(calls[0].fn).toBe('set_task_status');
    expect(calls[0].args).toEqual({ p_task: 't1', p_done: true });
  });

  it('maps a denial to PermissionError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: { message: 'not_found_or_denied', code: '42501' } }) });
    await expect(setTaskStatus('t1', true, client)).rejects.toBeInstanceOf(PermissionError);
  });
});

describe('addNote', () => {
  it('calls add_note with the idempotency key and returns the id', async () => {
    const { client, calls } = fakeClient({ rpc: () => ({ data: 'act-123', error: null }) });
    const id = await addNote({ contactId: 'c1', body: '  Left a voicemail  ' }, 'idem-1', client);
    expect(id).toBe('act-123');
    expect(calls[0].fn).toBe('add_note');
    expect(calls[0].args).toMatchObject({ p_key: 'idem-1', p_contact: 'c1', p_body: 'Left a voicemail' });
  });

  it('maps a module/location denial to PermissionError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: { message: 'module_denied', code: '42501' } }) });
    await expect(addNote({ contactId: 'c1', body: 'x' }, 'k', client)).rejects.toBeInstanceOf(PermissionError);
  });

  it('maps an empty-note rejection to ValidationError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: { message: 'empty_note', code: '23514' } }) });
    await expect(addNote({ contactId: 'c1', body: '' }, 'k', client)).rejects.toBeInstanceOf(ValidationError);
  });

  it('treats a missing id (no error) as a BackendError', async () => {
    const { client } = fakeClient({ rpc: () => ({ data: null, error: null }) });
    await expect(addNote({ contactId: 'c1', body: 'x' }, 'k', client)).rejects.toBeInstanceOf(BackendError);
  });
});

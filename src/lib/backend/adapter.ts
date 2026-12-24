/**
 * Server-authoritative data adapter (Task 1.4).
 *
 * Writes go through the security-definer RPCs (`intake_inquiry`, `move_stage`)
 * so the operation is atomic, idempotent, and RLS/authorization-checked on the
 * server. Reads come from a tenant-scoped read model; RLS filters rows to the
 * caller's workspace/location/role. This layer never sends a client-supplied
 * workspace_id — scope is derived from the authenticated session.
 */
import type { Activity, Association, Contact, PipelineStageKey, Task } from '../types';
import type { NewInquiryInput } from '../actions';
import { getBackendClient, type BackendClient, type PostgrestError } from './client';
import {
  toContact,
  toActivity,
  toIntakeArgs,
  toTask,
  toCreateTaskArgs,
  toAddNoteArgs,
  toAssociation,
  type NewTaskInput,
  type NewNoteInput,
} from './mappers';
import type {
  ActivityRow,
  AssociationRow,
  ContactWithPipelineRow,
  LocationRow,
  MembershipRow,
  TaskBoardRow,
} from './types';

/** Thrown when the server refuses on RLS / module / location / session grounds. */
export class PermissionError extends Error {}
/** Thrown when server-side validation rejects the input. */
export class ValidationError extends Error {}
/** Thrown when an optimistic-concurrency check fails (the row changed under us). */
export class ConflictError extends Error {}
/** Any other backend/transport failure. */
export class BackendError extends Error {}

const PERMISSION_CODES = new Set(['42501']);
const VALIDATION_CODES = new Set(['23514', '23505', '22P02']);
// 40001 (serialization_failure) carries the move_stage stale-version conflict.
const CONFLICT_CODES = new Set(['40001']);
const PERMISSION_MSGS = ['no_workspace', 'module_denied', 'location_denied', 'denied'];
const VALIDATION_MSGS = ['missing_', 'invalid_', 'bad_stage'];
const CONFLICT_MSGS = ['stale_version', 'conflict'];

function mapError(error: PostgrestError): Error {
  const code = error.code ?? '';
  const msg = error.message ?? '';
  if (CONFLICT_CODES.has(code) || CONFLICT_MSGS.some((m) => msg.includes(m))) {
    return new ConflictError(msg || 'This record changed');
  }
  if (PERMISSION_CODES.has(code) || PERMISSION_MSGS.some((m) => msg.includes(m))) {
    return new PermissionError(msg || 'Permission denied');
  }
  if (VALIDATION_CODES.has(code) || VALIDATION_MSGS.some((m) => msg.includes(m))) {
    return new ValidationError(msg || 'Invalid input');
  }
  return new BackendError(msg || 'Backend request failed');
}

/**
 * Create an inquiry atomically and idempotently. `idempotencyKey` must be
 * stable across retries of the same user submission so a double-click/retry
 * creates exactly one record. Returns the new contact id.
 */
export async function intakeInquiry(
  input: NewInquiryInput,
  idempotencyKey: string,
  client: BackendClient = getBackendClient(),
): Promise<string> {
  const { data, error } = await client.rpc<string>(
    'intake_inquiry',
    toIntakeArgs(input, idempotencyKey) as unknown as Record<string, unknown>,
  );
  if (error) throw mapError(error);
  if (!data) throw new BackendError('intake_inquiry returned no id');
  return data;
}

/**
 * Advance a pipeline entry to a new stage (append-only history server-side).
 * When `expectedVersion` is supplied, the server refuses the move if the entry
 * has advanced since it was read (optimistic concurrency) — surfaced as a
 * ConflictError so the UI can revert → refresh → compare instead of silently
 * overwriting a concurrent move.
 */
export async function moveStage(
  pipelineEntryId: string,
  toStage: PipelineStageKey,
  expectedVersion?: number | null,
  client: BackendClient = getBackendClient(),
): Promise<void> {
  const { error } = await client.rpc<null>('move_stage', {
    p_entry: pipelineEntryId,
    p_to_stage_key: toStage,
    p_expected_version: expectedVersion ?? null,
  });
  if (error) throw mapError(error);
}

/**
 * List contacts with their current pipeline stage, scoped by RLS to the
 * caller's tenant/locations/role. Reads a tenant-scoped read model; the UI
 * never widens its own scope.
 */
export async function listContacts(
  client: BackendClient = getBackendClient(),
): Promise<Contact[]> {
  const { data, error } = await client
    .from('contact_pipeline')
    .select<ContactWithPipelineRow>('*')
    .order('created_at', { ascending: false });
  if (error) throw mapError(error);
  return (data ?? []).map(toContact);
}

/**
 * List tasks with their contact's name, scoped by RLS to the caller's
 * tenant/locations. Reads the `task_board` read model (security_invoker), so
 * the UI never widens its own scope.
 */
export async function listTasks(
  client: BackendClient = getBackendClient(),
): Promise<Task[]> {
  const { data, error } = await client
    .from('task_board')
    .select<TaskBoardRow>('*')
    .order('created_at', { ascending: false });
  if (error) throw mapError(error);
  return (data ?? []).map(toTask);
}

/**
 * List the activity feed (append-only), scoped by RLS to the caller's
 * tenant/locations. Reads the `activity_feed` read model (security_invoker).
 */
export async function listActivities(
  client: BackendClient = getBackendClient(),
): Promise<Activity[]> {
  const { data, error } = await client
    .from('activity_feed')
    .select<ActivityRow>('*')
    .order('created_at', { ascending: false });
  if (error) throw mapError(error);
  return (data ?? []).map(toActivity);
}

/**
 * Create a task against a contact atomically + idempotently (logs a
 * 'task_created' activity server-side). `idempotencyKey` must be stable across
 * retries of the same submission. Returns the new task id.
 */
export async function createTask(
  input: NewTaskInput,
  idempotencyKey: string,
  client: BackendClient = getBackendClient(),
): Promise<string> {
  const { data, error } = await client.rpc<string>(
    'create_task',
    toCreateTaskArgs(input, idempotencyKey) as unknown as Record<string, unknown>,
  );
  if (error) throw mapError(error);
  if (!data) throw new BackendError('create_task returned no id');
  return data;
}

/**
 * Toggle a task open/done (append-only completion history server-side). Mirrors
 * the local toggleTask: 'task_completed' on done, 'task_created' on reopen.
 */
export async function setTaskStatus(
  taskId: string,
  done: boolean,
  client: BackendClient = getBackendClient(),
): Promise<void> {
  const { error } = await client.rpc<null>('set_task_status', {
    p_task: taskId,
    p_done: done,
  });
  if (error) throw mapError(error);
}

/**
 * Append a note to a contact's timeline atomically + idempotently (stored as an
 * append-only 'note' activity server-side). `idempotencyKey` must be stable
 * across retries of the same submission. Returns the new activity id.
 */
export async function addNote(
  input: NewNoteInput,
  idempotencyKey: string,
  client: BackendClient = getBackendClient(),
): Promise<string> {
  const { data, error } = await client.rpc<string>(
    'add_note',
    toAddNoteArgs(input, idempotencyKey) as unknown as Record<string, unknown>,
  );
  if (error) throw mapError(error);
  if (!data) throw new BackendError('add_note returned no id');
  return data;
}

/**
 * Link an inquiry to an existing person (association, never a merge) atomically
 * + idempotently. Both contact rows are left unchanged server-side. Returns the
 * association id; re-linking a live pair returns that link.
 */
export async function associateContact(
  inquiryId: string,
  personId: string,
  idempotencyKey: string,
  client: BackendClient = getBackendClient(),
): Promise<string> {
  const { data, error } = await client.rpc<string>('associate_contact', {
    p_key: idempotencyKey,
    p_inquiry: inquiryId,
    p_person: personId,
  });
  if (error) throw mapError(error);
  if (!data) throw new BackendError('associate_contact returned no id');
  return data;
}

/** Remove an association (idempotent). Neither contact is touched. */
export async function unlinkAssociation(
  associationId: string,
  client: BackendClient = getBackendClient(),
): Promise<void> {
  const { error } = await client.rpc<null>('unlink_association', { p_association: associationId });
  if (error) throw mapError(error);
}

/** Live associations visible to the caller (RLS: only when both records are). */
export async function listAssociations(
  client: BackendClient = getBackendClient(),
): Promise<Association[]> {
  const { data, error } = await client
    .from('contact_associations')
    .select<AssociationRow>('*')
    .order('created_at', { ascending: false });
  if (error) throw mapError(error);
  return (data ?? []).filter((r) => !r.unlinked_at).map(toAssociation);
}

/**
 * The authenticated caller's own workspace membership (tenant, role, allowed
 * locations) joined with the role's module list. RLS + the `my_membership`
 * view scope this to `auth.uid()`; returns null when there is no membership.
 */
export async function getMyMembership(
  client: BackendClient = getBackendClient(),
): Promise<MembershipRow | null> {
  const { data, error } = await client
    .from('my_membership')
    .select<MembershipRow>('*');
  if (error) throw mapError(error);
  return data?.[0] ?? null;
}

/** Locations visible to the caller (RLS-scoped to their tenant). */
export async function listLocations(
  client: BackendClient = getBackendClient(),
): Promise<LocationRow[]> {
  const { data, error } = await client
    .from('locations')
    .select<LocationRow>('*')
    .order('name', { ascending: true });
  if (error) throw mapError(error);
  return data ?? [];
}

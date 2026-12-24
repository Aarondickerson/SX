/**
 * Data-source hook layer (Task 1.4).
 *
 * One seam the slice's pages consume for contacts + intake + stage moves. It
 * branches on the VITE_DATA_BACKEND flag:
 *   - 'local'    → the existing synchronous localStorage store (demo default;
 *                  behaviour is byte-for-byte unchanged).
 *   - 'supabase' → the server-authoritative adapter via TanStack Query, with
 *                  real loading / error / permission / empty / success states.
 *
 * Keeping both behind one interface means pages have no backend conditionals
 * and the rollout is reversible by flipping the flag.
 */
import { useCallback, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isSupabaseBackend } from './backend/env';
import {
  PermissionError,
  intakeInquiry as rpcIntake,
  listContacts as rpcListContacts,
  listTasks as rpcListTasks,
  moveStage as rpcMoveStage,
  createTask as rpcCreateTask,
  setTaskStatus as rpcSetTaskStatus,
  addNote as rpcAddNote,
  associateContact as rpcAssociate,
  unlinkAssociation as rpcUnlink,
  listAssociations as rpcListAssociations,
} from './backend';
import { useDb } from './useStore';
import { scopedContacts, scopedTasks, type Scope } from './selectors';
import {
  createInquiry,
  moveStage as localMoveStage,
  createTask as localCreateTask,
  toggleTask as localToggleTask,
  addNote as localAddNote,
  associateContacts as localAssociate,
  unlinkAssociation as localUnlink,
  type NewInquiryInput,
} from './actions';
import { useSession } from './session';
import type { Association, Contact, ID, PipelineStageKey, Task, TaskKind } from './types';

export type { Scope } from './selectors';

export interface ContactsResult {
  contacts: Contact[];
  isLoading: boolean;
  isError: boolean;
  isPermissionDenied: boolean;
  error: Error | null;
  /** The data source actually in use, for a "demo data" vs "live" indicator. */
  source: 'local' | 'supabase';
  refetch: () => void;
}

const CONTACTS_KEY = ['contacts', 'pipeline'] as const;
const TASKS_KEY = ['tasks', 'board'] as const;
const ACTIVITY_KEY = ['activity', 'feed'] as const;
const ASSOCIATIONS_KEY = ['associations'] as const;

/** Contacts for the active location scope, from whichever backend is selected. */
export function useContactsData(scope: Scope): ContactsResult {
  const supabase = isSupabaseBackend();
  const db = useDb();

  const query = useQuery({
    queryKey: CONTACTS_KEY,
    queryFn: () => rpcListContacts(),
    enabled: supabase,
  });

  if (!supabase) {
    return {
      contacts: scopedContacts(db, scope),
      isLoading: false,
      isError: false,
      isPermissionDenied: false,
      error: null,
      source: 'local',
      refetch: () => {},
    };
  }

  const err = query.error as Error | null;
  // Location scope is a UI filter *within* the user's RLS-allowed locations;
  // RLS already removed anything out of tenant/role/allowed-location.
  const contacts = (query.data ?? []).filter(
    (c) => scope === 'all' || scope == null || c.locationId === scope,
  );

  return {
    contacts,
    isLoading: query.isLoading,
    isError: query.isError,
    isPermissionDenied: err instanceof PermissionError,
    error: err,
    source: 'supabase',
    refetch: () => void query.refetch(),
  };
}

export interface TasksResult {
  tasks: Task[];
  isLoading: boolean;
  isError: boolean;
  isPermissionDenied: boolean;
  error: Error | null;
  source: 'local' | 'supabase';
  refetch: () => void;
}

/** Tasks for the active location scope, from whichever backend is selected. */
export function useTasksData(scope: Scope): TasksResult {
  const supabase = isSupabaseBackend();
  const db = useDb();

  const query = useQuery({
    queryKey: TASKS_KEY,
    queryFn: () => rpcListTasks(),
    enabled: supabase,
  });

  if (!supabase) {
    return {
      tasks: scopedTasks(db, scope),
      isLoading: false,
      isError: false,
      isPermissionDenied: false,
      error: null,
      source: 'local',
      refetch: () => {},
    };
  }

  const err = query.error as Error | null;
  const tasks = (query.data ?? []).filter(
    (t) => scope === 'all' || scope == null || t.locationId === scope,
  );

  return {
    tasks,
    isLoading: query.isLoading,
    isError: query.isError,
    isPermissionDenied: err instanceof PermissionError,
    error: err,
    source: 'supabase',
    refetch: () => void query.refetch(),
  };
}

export interface IntakeResult {
  /** Create an inquiry; resolves to the new contact id. */
  submit: (input: NewInquiryInput) => Promise<string>;
  isPending: boolean;
  error: Error | null;
}

function newIdempotencyKey(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

/**
 * Intake an inquiry. Local mode calls the synchronous demo action. Supabase
 * mode calls the atomic, idempotent RPC.
 *
 * The idempotency key is stable per *logical submission* (finding M4): it is
 * generated once and reused across retries, so if the first request succeeds
 * server-side but its response is lost (network drop) and the user retries, the
 * RPC dedupes on `(workspace_id, key)` and returns the original record instead
 * of creating a duplicate. The key rotates only after a confirmed success, so
 * the next distinct submission gets a fresh key.
 */
export function useIntakeInquiry(): IntakeResult {
  const supabase = isSupabaseBackend();
  const qc = useQueryClient();
  const keyRef = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: ({ input, key }: { input: NewInquiryInput; key: string }) =>
      rpcIntake(input, key),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTACTS_KEY }),
  });

  const submit = useCallback(
    async (input: NewInquiryInput): Promise<string> => {
      if (!supabase) return createInquiry(input).id;
      // Reuse the pending key so a retry after a lost response is idempotent;
      // only mint a new one once there is no submission in flight.
      if (!keyRef.current) keyRef.current = newIdempotencyKey();
      const id = await mutation.mutateAsync({ input, key: keyRef.current });
      // Confirmed success: the next submission is a new logical intent.
      keyRef.current = null;
      return id;
    },
    [supabase, mutation],
  );

  return { submit, isPending: mutation.isPending, error: (mutation.error as Error) ?? null };
}

export interface MoveStageResult {
  move: (contact: Contact, to: PipelineStageKey, actorId?: ID) => Promise<void>;
  isPending: boolean;
  error: Error | null;
}

/** Move a contact's pipeline stage (append-only history server-side). */
export function useMoveStage(): MoveStageResult {
  const supabase = isSupabaseBackend();
  const qc = useQueryClient();
  const { user } = useSession();

  const mutation = useMutation({
    mutationFn: ({
      entryId,
      to,
      expectedVersion,
    }: {
      entryId: string;
      to: PipelineStageKey;
      expectedVersion: number | null;
    }) => rpcMoveStage(entryId, to, expectedVersion),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTACTS_KEY }),
  });

  const move = useCallback(
    async (contact: Contact, to: PipelineStageKey, actorId?: ID): Promise<void> => {
      if (!supabase) {
        localMoveStage(contact, to, actorId ?? user?.id);
        return;
      }
      if (!contact.pipelineEntryId) {
        throw new Error('No pipeline entry for this contact');
      }
      // Pass the version we last read so a concurrent move is detected
      // server-side (optimistic concurrency) rather than silently overwritten.
      await mutation.mutateAsync({
        entryId: contact.pipelineEntryId,
        to,
        expectedVersion: contact.pipelineEntryVersion ?? null,
      });
    },
    [supabase, mutation, user?.id],
  );

  return { move, isPending: mutation.isPending, error: (mutation.error as Error) ?? null };
}

export interface CreateTaskInput {
  contactId: ID;
  locationId: ID;
  title: string;
  kind: TaskKind;
  dueAt: string;
  assigneeId?: ID;
}

export interface CreateTaskResult {
  /** Create a task; resolves to the new task id. */
  create: (input: CreateTaskInput) => Promise<string>;
  isPending: boolean;
  error: Error | null;
}

/**
 * Create a task (operation C). Strict server-authoritative pending: the UI must
 * not show the task as created until this resolves. The idempotency key is
 * stable per logical submission and reused across retries (same policy as
 * intake) so a lost response + retry appends exactly one task server-side.
 */
export function useCreateTask(): CreateTaskResult {
  const supabase = isSupabaseBackend();
  const qc = useQueryClient();
  const keyRef = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: ({ input, key }: { input: CreateTaskInput; key: string }) =>
      rpcCreateTask(
        { contactId: input.contactId, title: input.title, kind: input.kind, dueAt: input.dueAt },
        key,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: TASKS_KEY });
      void qc.invalidateQueries({ queryKey: ACTIVITY_KEY });
    },
  });

  const create = useCallback(
    async (input: CreateTaskInput): Promise<string> => {
      if (!supabase) return localCreateTask(input).id;
      if (!keyRef.current) keyRef.current = newIdempotencyKey();
      const id = await mutation.mutateAsync({ input, key: keyRef.current });
      keyRef.current = null;
      return id;
    },
    [supabase, mutation],
  );

  return { create, isPending: mutation.isPending, error: (mutation.error as Error) ?? null };
}

export interface SetTaskStatusResult {
  setStatus: (task: Task, done: boolean) => Promise<void>;
  isPending: boolean;
  error: Error | null;
}

/**
 * Toggle a task's done state (operation D). This is the one write the spec
 * allows to be optimistic — it is binary, low-risk, and reversible. In Supabase
 * mode the TASKS_KEY cache is flipped immediately and rolled back on error; the
 * RPC is idempotent (done→done is a no-op) so a retry is always safe. Local
 * mode mutates the synchronous store directly.
 *
 * Pass `{ optimistic: false }` where nothing may read as done before the server
 * confirms (D04-3 follow-ups): the cache is then only refreshed after the write.
 */
export function useSetTaskStatus({ optimistic = true }: { optimistic?: boolean } = {}): SetTaskStatusResult {
  const supabase = isSupabaseBackend();
  const qc = useQueryClient();
  const { user } = useSession();

  const mutation = useMutation({
    mutationFn: ({ task, done }: { task: Task; done: boolean }) => rpcSetTaskStatus(task.id, done),
    onMutate: async ({ task, done }) => {
      if (!optimistic) return { prev: undefined };
      await qc.cancelQueries({ queryKey: TASKS_KEY });
      const prev = qc.getQueryData<Task[]>(TASKS_KEY);
      if (prev) {
        qc.setQueryData<Task[]>(
          TASKS_KEY,
          prev.map((t) =>
            t.id === task.id
              ? { ...t, status: done ? 'done' : 'open', completedAt: done ? new Date().toISOString() : undefined }
              : t,
          ),
        );
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      // Revert the optimistic flip; never leave the UI showing an unconfirmed state.
      if (ctx?.prev) qc.setQueryData(TASKS_KEY, ctx.prev);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: TASKS_KEY });
      void qc.invalidateQueries({ queryKey: ACTIVITY_KEY });
    },
  });

  const setStatus = useCallback(
    async (task: Task, done: boolean): Promise<void> => {
      if (!supabase) {
        // localToggleTask flips open↔done; only call it when a flip is needed.
        if ((task.status === 'open') === done) localToggleTask(task, user?.id);
        return;
      }
      await mutation.mutateAsync({ task, done });
    },
    [supabase, mutation, user?.id],
  );

  return { setStatus, isPending: mutation.isPending, error: (mutation.error as Error) ?? null };
}

export interface AddNoteResult {
  add: (contactId: ID, body: string) => Promise<void>;
  isPending: boolean;
  error: Error | null;
}

/**
 * Add a note to a contact's timeline (operation E). Strict pending; the
 * composer text is preserved until a confirmed success (the caller clears it
 * only on resolve). Idempotency key is stable per submission and reused on
 * retry, so a lost response + retry appends exactly one note server-side.
 */
export function useAddNote(): AddNoteResult {
  const supabase = isSupabaseBackend();
  const qc = useQueryClient();
  const { user } = useSession();
  const keyRef = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: ({ contactId, body, key }: { contactId: ID; body: string; key: string }) =>
      rpcAddNote({ contactId, body }, key),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ACTIVITY_KEY }),
  });

  const add = useCallback(
    async (contactId: ID, body: string): Promise<void> => {
      if (!supabase) {
        if (user) localAddNote(contactId, user.id, body);
        return;
      }
      if (!keyRef.current) keyRef.current = newIdempotencyKey();
      await mutation.mutateAsync({ contactId, body, key: keyRef.current });
      keyRef.current = null;
    },
    [supabase, mutation, user?.id],
  );

  return { add, isPending: mutation.isPending, error: (mutation.error as Error) ?? null };
}

export interface AssociationsResult {
  /** Live links where this contact is the inquiry or the person. */
  associations: Association[];
  isLoading: boolean;
  isError: boolean;
}

/** Live associations involving one contact, from whichever backend is selected. */
export function useAssociations(contactId: ID): AssociationsResult {
  const supabase = isSupabaseBackend();
  const db = useDb();
  const query = useQuery({
    queryKey: ASSOCIATIONS_KEY,
    queryFn: () => rpcListAssociations(),
    enabled: supabase,
  });
  const source = supabase ? (query.data ?? []) : db.associations;
  const associations = source.filter(
    (a) => !a.unlinkedAt && (a.inquiryId === contactId || a.personId === contactId),
  );
  return {
    associations,
    isLoading: supabase && query.isLoading,
    isError: supabase && query.isError,
  };
}

export interface AssociateResult {
  /** Link an inquiry to an existing person; resolves to the association id. */
  associate: (inquiryId: ID, personId: ID) => Promise<string>;
  isPending: boolean;
  error: Error | null;
}

/**
 * Association (SIXTH-642): link an inquiry to an existing person. Never a
 * merge — both records are kept. Strict pending, and the idempotency key is
 * reused across retries of the same link (same policy as intake).
 */
export function useAssociate(): AssociateResult {
  const supabase = isSupabaseBackend();
  const qc = useQueryClient();
  const { user } = useSession();
  const keyRef = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: ({ inquiryId, personId, key }: { inquiryId: ID; personId: ID; key: string }) =>
      rpcAssociate(inquiryId, personId, key),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ASSOCIATIONS_KEY });
      void qc.invalidateQueries({ queryKey: ACTIVITY_KEY });
    },
  });

  const associate = useCallback(
    async (inquiryId: ID, personId: ID): Promise<string> => {
      if (!supabase) return localAssociate(inquiryId, personId, user?.id).id;
      if (!keyRef.current) keyRef.current = newIdempotencyKey();
      const id = await mutation.mutateAsync({ inquiryId, personId, key: keyRef.current });
      keyRef.current = null;
      return id;
    },
    [supabase, mutation, user?.id],
  );

  return { associate, isPending: mutation.isPending, error: (mutation.error as Error) ?? null };
}

export interface UnlinkResult {
  unlink: (associationId: ID) => Promise<void>;
  isPending: boolean;
  error: Error | null;
}

/** Remove an association. Strict pending; the server treats a repeat as a no-op. */
export function useUnlinkAssociation(): UnlinkResult {
  const supabase = isSupabaseBackend();
  const qc = useQueryClient();
  const { user } = useSession();

  const mutation = useMutation({
    mutationFn: (associationId: ID) => rpcUnlink(associationId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ASSOCIATIONS_KEY });
      void qc.invalidateQueries({ queryKey: ACTIVITY_KEY });
    },
  });

  const unlink = useCallback(
    async (associationId: ID): Promise<void> => {
      if (!supabase) {
        localUnlink(associationId, user?.id);
        return;
      }
      await mutation.mutateAsync(associationId);
    },
    [supabase, mutation, user?.id],
  );

  return { unlink, isPending: mutation.isPending, error: (mutation.error as Error) ?? null };
}

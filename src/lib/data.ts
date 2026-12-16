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
  moveStage as rpcMoveStage,
} from './backend';
import { useDb } from './useStore';
import { scopedContacts, type Scope } from './selectors';
import { createInquiry, moveStage as localMoveStage, type NewInquiryInput } from './actions';
import { useSession } from './session';
import type { Contact, ID, PipelineStageKey } from './types';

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
    mutationFn: ({ entryId, to }: { entryId: string; to: PipelineStageKey }) =>
      rpcMoveStage(entryId, to),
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
      await mutation.mutateAsync({ entryId: contact.pipelineEntryId, to });
    },
    [supabase, mutation, user?.id],
  );

  return { move, isPending: mutation.isPending, error: (mutation.error as Error) ?? null };
}

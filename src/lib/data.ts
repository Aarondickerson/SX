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
import { useCallback } from 'react';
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

/**
 * Intake an inquiry. Local mode calls the synchronous demo action. Supabase
 * mode calls the atomic, idempotent RPC with a per-attempt idempotency key so a
 * double-click/retry creates exactly one record, then refreshes the cache.
 */
export function useIntakeInquiry(): IntakeResult {
  const supabase = isSupabaseBackend();
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ input, key }: { input: NewInquiryInput; key: string }) =>
      rpcIntake(input, key),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTACTS_KEY }),
  });

  const submit = useCallback(
    async (input: NewInquiryInput): Promise<string> => {
      if (!supabase) return createInquiry(input).id;
      const key =
        globalThis.crypto?.randomUUID?.() ??
        `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      return mutation.mutateAsync({ input, key });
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

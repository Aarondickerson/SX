/**
 * Supabase client factory + the minimal structural port the adapter depends on.
 *
 * The adapter is written against `BackendClient` (not the full SupabaseClient
 * type) so it can be exercised with a lightweight fake in unit tests, and so a
 * different transport could be substituted without touching the adapter.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireSupabaseEnv } from './env';

export interface PostgrestError {
  message: string;
  code?: string;
}
export interface PostgrestResponse<T> {
  data: T | null;
  error: PostgrestError | null;
}

/** A thenable PostgREST select chain, narrowed to what the adapter uses. */
export interface SelectBuilder<T> extends PromiseLike<PostgrestResponse<T[]>> {
  eq(column: string, value: unknown): SelectBuilder<T>;
  order(column: string, opts?: { ascending?: boolean }): SelectBuilder<T>;
}

export interface BackendClient {
  rpc<T>(fn: string, args?: Record<string, unknown>): PromiseLike<PostgrestResponse<T>>;
  from(table: string): { select<T>(columns?: string): SelectBuilder<T> };
}

let cached: BackendClient | null = null;
let cachedSupabase: SupabaseClient | null = null;

/** Lazily create (and memoize) the real Supabase client. */
export function getSupabaseClient(): SupabaseClient {
  if (cachedSupabase) return cachedSupabase;
  const { url, anonKey } = requireSupabaseEnv();
  // auth: persist the session so a reload keeps the user signed in; refresh
  // tokens automatically. RLS is enforced server-side regardless.
  cachedSupabase = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  return cachedSupabase;
}

/** Lazily create (and memoize) the real Supabase client as a BackendClient. */
export function getBackendClient(): BackendClient {
  if (cached) return cached;
  cached = getSupabaseClient() as unknown as BackendClient;
  return cached;
}

/** Test seam: inject a fake client (and reset between tests). */
export function __setBackendClient(client: BackendClient | null): void {
  cached = client;
}

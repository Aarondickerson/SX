/**
 * Data-backend selection (Task 1.4).
 *
 * The app runs against the local demo store by default. Setting
 * `VITE_DATA_BACKEND=supabase` (plus the Supabase URL + publishable key) routes
 * reads/writes through the server-authoritative adapter instead. Keeping this a
 * flag makes the rollout reversible and preserves the working demo.
 *
 * Only the publishable/anon key is ever read on the client — the secret key is
 * server-only and must never appear in a VITE_* variable.
 */
export type DataBackend = 'local' | 'supabase';

export function dataBackend(): DataBackend {
  return import.meta.env.VITE_DATA_BACKEND === 'supabase' ? 'supabase' : 'local';
}

export function isSupabaseBackend(): boolean {
  return dataBackend() === 'supabase';
}

export interface SupabaseEnv {
  url: string;
  /** The anon/publishable key. RLS-bound; safe for the browser bundle. */
  anonKey: string;
}

/** Returns the client-safe Supabase env, or throws a clear error if missing. */
export function requireSupabaseEnv(): SupabaseEnv {
  const url = import.meta.env.VITE_SUPABASE_URL;
  // Accept VITE_SUPABASE_ANON_KEY (preferred) or the older PUBLISHABLE name.
  const anonKey =
    import.meta.env.VITE_SUPABASE_ANON_KEY ??
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anonKey) {
    throw new Error(
      'Supabase backend selected but VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set.',
    );
  }
  return { url, anonKey };
}

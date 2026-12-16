/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Which data backend the app reads/writes through. Defaults to 'local'. */
  readonly VITE_DATA_BACKEND?: 'local' | 'supabase';
  /** Supabase project URL (client-safe). */
  readonly VITE_SUPABASE_URL?: string;
  /** Supabase anon key (client-safe; RLS-gated). Preferred name. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Deprecated alias for the anon key; kept for backward compatibility. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

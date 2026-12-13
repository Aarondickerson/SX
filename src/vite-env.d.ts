/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Which data backend the app reads/writes through. Defaults to 'local'. */
  readonly VITE_DATA_BACKEND?: 'local' | 'supabase';
  /** Supabase project URL (client-safe). */
  readonly VITE_SUPABASE_URL?: string;
  /** Supabase publishable/anon key (client-safe; RLS-gated). */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

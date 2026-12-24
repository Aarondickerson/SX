// Runnable DB harness: loads the REAL supabase/migrations + seed into an
// in-process Postgres (pglite), with a test-only shim for Supabase's
// `auth.uid()` and a non-superuser role so RLS is actually enforced.
// No Docker, no live Supabase, synthetic data only.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const sql = (p: string) => readFileSync(resolve(root, p), 'utf8');

// Synthetic user ids (match seed memberships).
export const U = {
  aAdmin: 'aaaa0001-0000-0000-0000-000000000000',
  aFront: 'aaaa0002-0000-0000-0000-000000000000',
  aMkt: 'aaaa0003-0000-0000-0000-000000000000',
  bFront: 'bbbb0001-0000-0000-0000-000000000000',
  cAdmin: 'cccc0001-0000-0000-0000-000000000000',
};
export const LOC = {
  creekside: 'a1000000-0000-0000-0000-000000000000',
  researchForest: 'a2000000-0000-0000-0000-000000000000',
  downtown: 'b1000000-0000-0000-0000-000000000000',
};
export const ROW = {
  contactA: 'a0000000-0000-0000-0000-0000000000c1',
  contactB: 'b0000000-0000-0000-0000-0000000000c1',
  entryA: 'a0000000-0000-0000-0000-0000000000d1',
  taskA: 'a0000000-0000-0000-0000-0000000000b1',
  taskB: 'b0000000-0000-0000-0000-0000000000b1',
};

export async function freshDb() {
  const db = new PGlite();
  // auth shim (test-only; Supabase provides the real auth.uid()).
  await db.exec(`
    create schema if not exists auth;
    create or replace function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;
    -- Supabase ships these roles; create them BEFORE migrations so policies
    -- that reference the authenticated/anon roles load cleanly. app_user and
    -- app_anon inherit them so the tests can run under each (mirroring how
    -- PostgREST switches to authenticated/anon after validating the JWT).
    create role anon nologin;
    create role authenticated nologin;
    create role app_user nologin;
    create role app_anon nologin;
    grant authenticated to app_user;
    grant anon to app_anon;
  `);
  await db.exec(sql('supabase/migrations/0001_schema.sql'));
  await db.exec(sql('supabase/migrations/0002_rls.sql'));
  await db.exec(sql('supabase/migrations/0003_intake_rpc.sql'));
  await db.exec(sql('supabase/migrations/0004_read_models.sql'));
  await db.exec(sql('supabase/migrations/0005_my_membership.sql'));
  // Baseline grants mirror Supabase's permissive defaults for BOTH the anon and
  // authenticated API roles (anon can read tables/execute public functions),
  // so the hardening migration below (0006) is exercised against the real
  // pre-hardening state: its revokes must actually remove anon's access.
  await db.exec(`
    grant usage on schema public, auth to anon, authenticated;
    grant select on all tables in schema public to anon, authenticated;
    grant insert, update, delete on all tables in schema public to authenticated;
    grant execute on all functions in schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
  `);
  // 0006 relocates the scope helpers to `private`, scopes every policy to
  // `authenticated`, and revokes write-RPC EXECUTE from anon/public (M1–M3).
  await db.exec(sql('supabase/migrations/0006_rls_hardening.sql'));
  // 0007 adds the tasks/activity read models + write RPCs (U01/U02). Must run
  // before the seed, which populates the new tasks.kind column.
  await db.exec(sql('supabase/migrations/0007_tasks_activity.sql'));
  // 0008 adds the append-only note write RPC (U02 operation E).
  await db.exec(sql('supabase/migrations/0008_note_rpc.sql'));
  // 0009 adds the set_task_status module gate (D2) + move_stage optimistic
  // concurrency guard and the read-model version column (D1).
  await db.exec(sql('supabase/migrations/0009_authz_concurrency.sql'));
  // 0010 adds reversible inquiry ↔ person association (not a merge).
  await db.exec(sql('supabase/migrations/0010_contact_associations.sql'));
  await db.exec(sql('supabase/seed.sql'));
  return db;
}

/** Run `fn` as the given user under the restricted (RLS-enforced) role. */
export async function asUser<T>(
  db: PGlite,
  userId: string | null,
  fn: (q: (text: string, params?: unknown[]) => Promise<{ rows: unknown[]; affectedRows?: number }>) => Promise<T>,
): Promise<T> {
  await db.exec(`set role postgres;`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId ?? '']);
  await db.exec(`set role app_user;`);
  try {
    const q = (text: string, params: unknown[] = []) =>
      db.query(text, params) as Promise<{ rows: unknown[]; affectedRows?: number }>;
    return await fn(q);
  } finally {
    await db.exec(`set role postgres;`);
  }
}

/**
 * Run `fn` as an unauthenticated `anon` caller (null auth.uid()) under the
 * restricted anon role, so policies scoped `to authenticated` and RPC EXECUTE
 * revoked from anon are actually enforced.
 */
export async function asAnon<T>(
  db: PGlite,
  fn: (q: (text: string, params?: unknown[]) => Promise<{ rows: unknown[]; affectedRows?: number }>) => Promise<T>,
): Promise<T> {
  await db.exec(`set role postgres;`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, ['']);
  await db.exec(`set role app_anon;`);
  try {
    const q = (text: string, params: unknown[] = []) =>
      db.query(text, params) as Promise<{ rows: unknown[]; affectedRows?: number }>;
    return await fn(q);
  } finally {
    await db.exec(`set role postgres;`);
  }
}

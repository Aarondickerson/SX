// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshDb, asUser, asAnon, U } from './harness';

/**
 * Proves the 0006 hardening migration (audit findings M1–M3) against the REAL
 * migrations + RLS under pglite, exercising the restricted anon/authenticated
 * roles. No Docker, no live Supabase, synthetic data only.
 *
 *   M1 — every policy is scoped `to authenticated`; anon is subject to none.
 *   M2 — the SECURITY DEFINER scope helpers live in `private`, not public.
 *   M3 — EXECUTE on the write RPCs is revoked from anon/public.
 */

const INTAKE_SIG = 'intake_inquiry(uuid,uuid,text,text,text,text,text,text,text,boolean,text)';
const MOVE_SIG = 'move_stage(uuid,text,integer)';

let db: PGlite;
beforeEach(async () => {
  db = await freshDb();
});
afterEach(async () => {
  await db.close();
});

describe('M1 — policies scoped to authenticated', () => {
  it('no policy applies to PUBLIC (every policy names an explicit role)', async () => {
    await db.exec('set role postgres;');
    const r = await db.query<{ n: number }>(
      `select count(*)::int as n from pg_policy where 0 = any(polroles)`,
    );
    expect(r.rows[0]!.n).toBe(0);
  });

  it('every policy on public tables targets the authenticated role', async () => {
    await db.exec('set role postgres;');
    const r = await db.query<{ polname: string; roles: string[] }>(
      `select pol.polname,
              (select array_agg(rolname order by rolname) from pg_roles where oid = any(pol.polroles)) as roles
       from pg_policy pol
       join pg_class c on c.oid = pol.polrelid
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public'`,
    );
    expect(r.rows.length).toBeGreaterThan(0);
    for (const row of r.rows) {
      expect(row.roles, `policy ${row.polname}`).toEqual(['authenticated']);
    }
  });

  it('an anon caller sees zero rows on a tenant table (no permissive policy)', async () => {
    const rows = await asAnon(db, async (q) => (await q('select * from contacts')).rows);
    expect(rows).toHaveLength(0);
  });

  it('an authenticated caller still sees their tenant rows (regression)', async () => {
    const rows = await asUser(db, U.aAdmin, async (q) => (await q('select * from contacts')).rows);
    expect(rows.length).toBeGreaterThan(0);
  });
});

describe('M2 — scope helpers relocated out of the exposed public schema', () => {
  it('auth_workspace/auth_can_location/auth_has_module live only in private', async () => {
    await db.exec('set role postgres;');
    const r = await db.query<{ proname: string; nspname: string }>(
      `select p.proname, n.nspname
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where p.proname in ('auth_workspace','auth_can_location','auth_has_module')
       order by p.proname, n.nspname`,
    );
    expect(r.rows.length).toBe(3);
    for (const row of r.rows) {
      expect(row.nspname, `${row.proname} schema`).toBe('private');
    }
  });

  it('no SECURITY DEFINER function remains in public without a pinned search_path', async () => {
    await db.exec('set role postgres;');
    const r = await db.query<{ proname: string }>(
      `select p.proname
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.prosecdef
         and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%')`,
    );
    expect(r.rows).toHaveLength(0);
  });

  it('anon has no USAGE on the private schema', async () => {
    await db.exec('set role postgres;');
    const r = await db.query<{ ok: boolean }>(
      `select has_schema_privilege('anon', 'private', 'usage') as ok`,
    );
    expect(r.rows[0]!.ok).toBe(false);
  });
});

describe('M3 — write RPCs restricted to authenticated', () => {
  it('anon cannot EXECUTE the write RPCs; authenticated can', async () => {
    await db.exec('set role postgres;');
    const r = await db.query<{ who: string; intake: boolean; move: boolean }>(
      `select 'anon' as who,
              has_function_privilege('anon', '${INTAKE_SIG}', 'execute') as intake,
              has_function_privilege('anon', '${MOVE_SIG}', 'execute') as move
       union all
       select 'authenticated',
              has_function_privilege('authenticated', '${INTAKE_SIG}', 'execute'),
              has_function_privilege('authenticated', '${MOVE_SIG}', 'execute')`,
    );
    const anon = r.rows.find((x) => x.who === 'anon')!;
    const auth = r.rows.find((x) => x.who === 'authenticated')!;
    expect(anon.intake).toBe(false);
    expect(anon.move).toBe(false);
    expect(auth.intake).toBe(true);
    expect(auth.move).toBe(true);
  });

  it('an anon call to intake_inquiry is rejected with permission denied', async () => {
    await expect(
      asAnon(db, (q) =>
        q(
          `select intake_inquiry(p_key := $1, p_location := $2, p_first := $3, p_last := $4,
                                 p_phone := $5, p_email := $6, p_source := $7, p_consent := $8)`,
          [crypto.randomUUID(), crypto.randomUUID(), 'A', 'B', '555', null, 'web_form', 'opted_in'],
        ),
      ),
    ).rejects.toThrow(/permission denied/i);
  });

  it('an anon call to move_stage is rejected with permission denied', async () => {
    await expect(
      asAnon(db, (q) => q(`select move_stage($1, $2)`, [crypto.randomUUID(), 'contacted'])),
    ).rejects.toThrow(/permission denied/i);
  });
});

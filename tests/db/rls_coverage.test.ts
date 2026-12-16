// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { freshDb } from './harness';

/**
 * Security regression guard (from the R0 security audit, finding M5).
 *
 * The Supabase Data API exposes `public` tables to the anon/authenticated
 * roles by default (auto_expose_new_tables). A table shipped without RLS would
 * therefore be world-readable within those roles. These tests fail CI if any
 * future migration adds a `public` table without RLS, or a SECURITY DEFINER
 * function without a pinned search_path. Runs offline on pglite (no Docker).
 */
describe('RLS / definer coverage across public schema', () => {
  it('every public base table has row level security enabled', async () => {
    const db = await freshDb();
    try {
      const res = (await db.query(`
        select c.relname as table
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public'
          and c.relkind = 'r'
          and c.relrowsecurity = false
        order by 1
      `)) as { rows: { table: string }[] };
      const without = res.rows.map((r) => r.table);
      expect(without, `public tables missing RLS: ${without.join(', ')}`).toEqual([]);
    } finally {
      await db.close();
    }
  });

  it('every SECURITY DEFINER function in public pins search_path', async () => {
    const db = await freshDb();
    try {
      const res = (await db.query(`
        select p.proname as fn
        from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.prosecdef = true
          and not exists (
            select 1 from unnest(coalesce(p.proconfig, '{}')) cfg
            where cfg ilike 'search_path=%'
          )
        order by 1
      `)) as { rows: { fn: string }[] };
      const unpinned = res.rows.map((r) => r.fn);
      expect(unpinned, `definer functions missing search_path: ${unpinned.join(', ')}`).toEqual([]);
    } finally {
      await db.close();
    }
  });
});

// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshDb, asUser, U, ROW } from './harness';

/**
 * contact_pipeline read model — must be tenant/location/role scoped exactly
 * like the base tables (security_invoker view), so the adapter's listContacts
 * cannot leak across tenants.
 */
let db: PGlite;
beforeAll(async () => {
  db = await freshDb();
});
afterAll(async () => {
  await db.close();
});

describe('contact_pipeline view (security_invoker RLS)', () => {
  it('returns the in-tenant contact with its stage + confidence', async () => {
    await asUser(db, U.aAdmin, async (q) => {
      const r = await q(
        `select id, stage_key, confidence from contact_pipeline where id = $1`,
        [ROW.contactA],
      );
      expect(r.rows.length).toBe(1);
      const row = r.rows[0] as { stage_key: string | null; confidence: number | null };
      expect(row.stage_key).toBe('new');
      expect(row.confidence).not.toBeNull();
    });
  });

  it('does not leak cross-tenant rows (A cannot see B via the view)', async () => {
    await asUser(db, U.aAdmin, async (q) => {
      const r = await q(`select id from contact_pipeline where id = $1`, [ROW.contactB]);
      expect(r.rows.length).toBe(0);
    });
  });

  it('a role without the patients module sees nothing', async () => {
    await asUser(db, U.aMkt, async (q) => {
      const r = await q(`select id from contact_pipeline`);
      expect(r.rows.length).toBe(0);
    });
  });
});

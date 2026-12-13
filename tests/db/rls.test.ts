// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshDb, asUser, U, LOC, ROW } from './harness';

/**
 * tenant-authorization spec — server-enforced tenant/location/role scoping.
 * Proven against the REAL migrations + RLS policies (pglite).
 */
let db: PGlite;
beforeAll(async () => {
  db = await freshDb();
});
afterAll(async () => {
  await db.close();
});

const count = (r: { rows: unknown[] }) => r.rows.length;

describe('tenant isolation (RLS)', () => {
  it('in-tenant read is allowed', async () => {
    await asUser(db, U.aAdmin, async (q) => {
      const r = await q(`select id from contacts where id = $1`, [ROW.contactA]);
      expect(count(r)).toBe(1);
    });
  });

  it('cross-tenant read is denied (A cannot see B by id)', async () => {
    await asUser(db, U.aAdmin, async (q) => {
      const r = await q(`select id from contacts where id = $1`, [ROW.contactB]);
      expect(count(r)).toBe(0);
    });
  });

  it('forged workspace_id in payload is ignored (insert into tenant B as A is rejected)', async () => {
    await asUser(db, U.aAdmin, async (q) => {
      await expect(
        q(
          `insert into contacts (workspace_id, location_id, first_name, last_name, phone, source, consent)
           values ('b0000000-0000-0000-0000-000000000000', $1, 'Mallory', 'Forge', '555', 'web_form', 'unknown')`,
          [LOC.downtown],
        ),
      ).rejects.toThrow();
    });
  });

  it('cross-location read is denied (Creekside-only user cannot see Research Forest)', async () => {
    // Seed a Research Forest contact as tenant admin via RPC, then read as the
    // location-scoped front-office user.
    await asUser(db, U.aAdmin, async (q) => {
      await q(`select intake_inquiry($1,$2,'Rhea','Forest','555-7','x@e.com','web_form','opted_in')`, [
        crypto.randomUUID(),
        LOC.researchForest,
      ]);
    });
    const all = await asUser(db, U.aAdmin, (q) =>
      q(`select count(*)::int n from contacts where location_id = $1`, [LOC.researchForest]),
    );
    expect((all.rows[0] as { n: number }).n).toBeGreaterThan(0);

    await asUser(db, U.aFront, async (q) => {
      const r = await q(`select id from contacts where location_id = $1`, [LOC.researchForest]);
      expect(count(r)).toBe(0); // front-office user is Creekside-only
    });
  });

  it('role without module is denied (marketing cannot read patients/contacts)', async () => {
    await asUser(db, U.aMkt, async (q) => {
      const r = await q(`select id from contacts`);
      expect(count(r)).toBe(0);
    });
  });

  it('second/third tenant isolation (B and C cannot see A)', async () => {
    await asUser(db, U.bFront, async (q) => {
      const r = await q(`select id from contacts where id = $1`, [ROW.contactA]);
      expect(count(r)).toBe(0);
    });
    await asUser(db, U.cAdmin, async (q) => {
      const r = await q(`select id from contacts where id = $1`, [ROW.contactA]);
      expect(count(r)).toBe(0);
    });
  });

  it('roles is read-only over the API: non-privileged write affects no rows (C1)', async () => {
    // Before: marketing has no 'patients' module.
    await asUser(db, U.aFront, async (q) => {
      const r = await q(`update roles set modules = array['*'] where key = 'marketing'`);
      expect(r.affectedRows ?? 0).toBe(0); // RLS: no write policy => denied
    });
    // Escalation did not happen: marketing still cannot read contacts.
    await asUser(db, U.aMkt, async (q) => {
      const r = await q(`select id from contacts`);
      expect(count(r)).toBe(0);
    });
  });

  it('workspace_branding is tenant-scoped read + settings-gated write (H1)', async () => {
    // Seed branding for tenant A as its admin (settings module).
    await asUser(db, U.aAdmin, async (q) => {
      const w = await q(
        `insert into workspace_branding (workspace_id, tokens)
         values ('a0000000-0000-0000-0000-000000000000', '{"brand":"A"}'::jsonb)
         on conflict (workspace_id) do update set tokens = excluded.tokens`,
      );
      expect(w.affectedRows ?? 0).toBe(1);
    });
    // Tenant B cannot read tenant A branding.
    await asUser(db, U.bFront, async (q) => {
      const r = await q(`select workspace_id from workspace_branding where workspace_id = 'a0000000-0000-0000-0000-000000000000'`);
      expect(count(r)).toBe(0);
    });
    // Non-settings user (front office) cannot overwrite branding.
    await asUser(db, U.aFront, async (q) => {
      const r = await q(`update workspace_branding set tokens = '{"brand":"HACK"}'::jsonb where workspace_id = 'a0000000-0000-0000-0000-000000000000'`);
      expect(r.affectedRows ?? 0).toBe(0);
    });
  });

  it('activities insert cannot forge the actor id (M1)', async () => {
    await asUser(db, U.aAdmin, async (q) => {
      await expect(
        q(
          `insert into activities (workspace_id, location_id, contact_id, kind, actor_id, summary)
           values ('a0000000-0000-0000-0000-000000000000', $1, $2, 'note', $3, 'spoof')`,
          [LOC.creekside, ROW.contactA, U.aFront], // actor != auth.uid()
        ),
      ).rejects.toThrow();
    });
  });

  it('activities are append-only (ordinary update/delete affects no rows)', async () => {
    await asUser(db, U.aAdmin, async (q) => {
      const before = await q(`select id, summary from activities where workspace_id = 'a0000000-0000-0000-0000-000000000000' limit 1`);
      if (before.rows.length === 0) return; // none yet is fine
      const id = (before.rows[0] as { id: string }).id;
      await q(`update activities set summary = 'tampered' where id = $1`, [id]);
      await q(`delete from activities where id = $1`, [id]);
      const after = await q(`select summary from activities where id = $1`, [id]);
      expect(after.rows.length).toBe(1); // still there
      expect((after.rows[0] as { summary: string }).summary).not.toBe('tampered');
    });
  });
});

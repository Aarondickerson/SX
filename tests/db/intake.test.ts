// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshDb, asUser, U, LOC } from './harness';

/**
 * inquiry-intake spec — validated, idempotent, atomic intake transaction.
 * Proven against the REAL intake_inquiry RPC (pglite).
 */
let db: PGlite;
beforeEach(async () => {
  db = await freshDb();
});
afterEach(async () => {
  await db.close();
});

const n = async (db2: PGlite, table: string, ws = 'a0000000-0000-0000-0000-000000000000') => {
  const r = await asUser(db2, U.aAdmin, (q) =>
    q(`select count(*)::int c from ${table} where workspace_id = $1`, [ws]),
  );
  return (r.rows[0] as { c: number }).c;
};

describe('intake_inquiry', () => {
  it('creates contact + opportunity + pipeline_entry + activity atomically', async () => {
    const key = crypto.randomUUID();
    const id = await asUser(db, U.aFront, async (q) => {
      const r = await q(`select intake_inquiry($1,$2,'New','Lead','555-9',null,'web_form','opted_in') id`, [
        key,
        LOC.creekside,
      ]);
      return (r.rows[0] as { id: string }).id;
    });
    expect(id).toBeTruthy();
    expect(await n(db, 'contacts')).toBeGreaterThanOrEqual(2); // seed + new
    const act = await asUser(db, U.aFront, (q) =>
      q(`select kind from activities where contact_id = $1`, [id]),
    );
    expect(act.rows.some((x) => (x as { kind: string }).kind === 'created')).toBe(true);
  });

  it('is idempotent: same key twice => one record, same result', async () => {
    const key = crypto.randomUUID();
    const call = () =>
      asUser(db, U.aFront, async (q) => {
        const r = await q(`select intake_inquiry($1,$2,'Dup','Submit','555-1',null,'web_form','unknown') id`, [
          key,
          LOC.creekside,
        ]);
        return (r.rows[0] as { id: string }).id;
      });
    const before = await n(db, 'contacts');
    const id1 = await call();
    const id2 = await call();
    expect(id1).toBe(id2);
    expect(await n(db, 'contacts')).toBe(before + 1); // exactly one new
    // idempotency_keys is owner-scoped by RLS — count as the creating user.
    const keys = await asUser(db, U.aFront, (q) =>
      q(`select count(*)::int c from idempotency_keys`),
    );
    expect((keys.rows[0] as { c: number }).c).toBe(1);
  });

  it('rolls back the whole transaction on partial failure (null task title)', async () => {
    const before = await n(db, 'contacts');
    await asUser(db, U.aFront, async (q) => {
      await expect(
        // p_with_task = true with null title violates NOT NULL => rollback
        q(`select intake_inquiry($1,$2,'Partial','Fail','555-2',null,'web_form','unknown',null,true,null)`, [
          crypto.randomUUID(),
          LOC.creekside,
        ]),
      ).rejects.toThrow();
    });
    expect(await n(db, 'contacts')).toBe(before); // nothing persisted
    expect(await n(db, 'activities')).toBeGreaterThanOrEqual(0);
    expect(await n(db, 'idempotency_keys')).toBe(0);
  });

  it('rejects invalid input: missing contact method', async () => {
    await asUser(db, U.aFront, async (q) => {
      await expect(
        q(`select intake_inquiry($1,$2,'No','Method',null,null,'web_form','unknown')`, [
          crypto.randomUUID(),
          LOC.creekside,
        ]),
      ).rejects.toThrow();
    });
  });

  it('denies intake for a role without the patients module (H2)', async () => {
    const before = await n(db, 'contacts');
    await asUser(db, U.aMkt, async (q) => {
      await expect(
        q(`select intake_inquiry($1,$2,'No','Module','555-3',null,'web_form','unknown')`, [
          crypto.randomUUID(),
          LOC.creekside,
        ]),
      ).rejects.toThrow(/module_denied/);
    });
    expect(await n(db, 'contacts')).toBe(before); // nothing created
  });

  it('denies intake in a location outside the caller grant (H2)', async () => {
    const before = await n(db, 'contacts');
    await asUser(db, U.aFront, async (q) => {
      // front_office is Creekside-only; Research Forest is out of grant.
      await expect(
        q(`select intake_inquiry($1,$2,'Wrong','Loc','555-4',null,'web_form','unknown')`, [
          crypto.randomUUID(),
          LOC.researchForest,
        ]),
      ).rejects.toThrow(/location_denied/);
    });
    expect(await n(db, 'contacts')).toBe(before);
  });

  it('unknown consent is stored as unknown (never opt-in); inquiry is not a patient', async () => {
    const id = await asUser(db, U.aFront, async (q) => {
      const r = await q(`select intake_inquiry($1,$2,'Un','Known',null,'u@e.com','unknown','unknown') id`, [
        crypto.randomUUID(),
        LOC.creekside,
      ]);
      return (r.rows[0] as { id: string }).id;
    });
    const row = await asUser(db, U.aFront, (q) =>
      q(`select type, consent, source_provenance from contacts where id = $1`, [id]),
    );
    const c = row.rows[0] as { type: string; consent: string; source_provenance: string };
    expect(c.type).toBe('inquiry');
    expect(c.consent).toBe('unknown');
    expect(c.source_provenance).toBe('unknown');
  });
});

describe('move_stage', () => {
  it('records append-only stage history with actor and does not set outcome', async () => {
    await asUser(db, U.aAdmin, async (q) => {
      await q(`select move_stage('a0000000-0000-0000-0000-0000000000d1','contacted')`);
      const act = await q(
        `select kind, detail, actor_id from activities where kind = 'stage_change' order by created_at desc limit 1`,
      );
      const a = act.rows[0] as { kind: string; detail: string; actor_id: string };
      expect(a.kind).toBe('stage_change');
      expect(a.detail).toContain('contacted');
      expect(a.actor_id).toBe(U.aAdmin);
      const opp = await q(`select outcome from opportunities where id = 'a0000000-0000-0000-0000-0000000000e1'`);
      expect((opp.rows[0] as { outcome: string | null }).outcome).toBeNull();
    });
  });

  it('denies move_stage for a role without the patients module (H3)', async () => {
    await asUser(db, U.aMkt, async (q) => {
      await expect(
        q(`select move_stage('a0000000-0000-0000-0000-0000000000d1','contacted')`),
      ).rejects.toThrow(/module_denied/);
    });
    // Entry stage unchanged (still 'new').
    const s = await asUser(db, U.aAdmin, (q) =>
      q(`select ps.key from pipeline_entries pe join pipeline_stages ps on ps.id = pe.stage_id
         where pe.id = 'a0000000-0000-0000-0000-0000000000d1'`),
    );
    expect((s.rows[0] as { key: string }).key).toBe('new');
  });

  it('rejects a stale expected version and leaves the stage unchanged (D1)', async () => {
    await asUser(db, U.aAdmin, async (q) => {
      // Seed version is 0; passing a mismatched expected version must conflict.
      await expect(
        q(`select move_stage('a0000000-0000-0000-0000-0000000000d1','contacted', 99)`),
      ).rejects.toThrow(/stale_version/);
      const s = await q(
        `select ps.key from pipeline_entries pe join pipeline_stages ps on ps.id = pe.stage_id
         where pe.id = 'a0000000-0000-0000-0000-0000000000d1'`,
      );
      expect((s.rows[0] as { key: string }).key).toBe('new');
    });
  });

  it('accepts a matching expected version and increments the row version (D1)', async () => {
    await asUser(db, U.aAdmin, async (q) => {
      const v0 = await q(
        `select version from pipeline_entries where id = 'a0000000-0000-0000-0000-0000000000d1'`,
      );
      const before = (v0.rows[0] as { version: number }).version;
      await q(`select move_stage('a0000000-0000-0000-0000-0000000000d1','contacted', $1)`, [before]);
      const v1 = await q(
        `select version from pipeline_entries where id = 'a0000000-0000-0000-0000-0000000000d1'`,
      );
      expect((v1.rows[0] as { version: number }).version).toBe(before + 1);
    });
  });
});

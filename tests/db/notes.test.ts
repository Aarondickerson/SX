// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshDb, asUser, asAnon, U, ROW } from './harness';

/**
 * add_note (U02 operation E) — proven against the REAL migration (0008) under
 * pglite with RLS enforced: append-only note activity, idempotent create,
 * server-side validation + authorization, and least-privilege EXECUTE.
 */
let db: PGlite;
beforeEach(async () => {
  db = await freshDb();
});
afterEach(async () => {
  await db.close();
});

const countNotesA = async () => {
  const r = await asUser(db, U.aAdmin, (q) =>
    q(`select count(*)::int c from activities where kind = 'note'
       and workspace_id = 'a0000000-0000-0000-0000-000000000000'`),
  );
  return (r.rows[0] as { c: number }).c;
};

describe('add_note', () => {
  it('appends a note activity (kind=note, body in detail) and returns its id', async () => {
    const id = await asUser(db, U.aFront, async (q) => {
      const r = await q(`select add_note($1,$2,'Called, left a voicemail') id`, [
        crypto.randomUUID(),
        ROW.contactA,
      ]);
      return (r.rows[0] as { id: string }).id;
    });
    expect(id).toBeTruthy();
    const row = await asUser(db, U.aFront, (q) =>
      q(`select kind, summary, detail from activities where id = $1`, [id]),
    );
    const a = row.rows[0] as { kind: string; summary: string; detail: string };
    expect(a.kind).toBe('note');
    expect(a.summary).toBe('Note added');
    expect(a.detail).toBe('Called, left a voicemail');
  });

  it('is idempotent: same key twice => one note, same id', async () => {
    const key = crypto.randomUUID();
    const call = () =>
      asUser(db, U.aFront, async (q) => {
        const r = await q(`select add_note($1,$2,'Dup note') id`, [key, ROW.contactA]);
        return (r.rows[0] as { id: string }).id;
      });
    const before = await countNotesA();
    const id1 = await call();
    const id2 = await call();
    expect(id1).toBe(id2);
    expect(await countNotesA()).toBe(before + 1);
  });

  it('rejects an empty note body', async () => {
    await asUser(db, U.aFront, async (q) => {
      await expect(q(`select add_note($1,$2,'   ')`, [crypto.randomUUID(), ROW.contactA])).rejects.toThrow(
        /empty_note/,
      );
    });
  });

  it('denies add_note for a role without the patients module', async () => {
    const before = await countNotesA();
    await asUser(db, U.aMkt, async (q) => {
      await expect(q(`select add_note($1,$2,'No module')`, [crypto.randomUUID(), ROW.contactA])).rejects.toThrow(
        /module_denied/,
      );
    });
    expect(await countNotesA()).toBe(before);
  });

  it('denies add_note against a cross-tenant contact', async () => {
    await asUser(db, U.aFront, async (q) => {
      await expect(q(`select add_note($1,$2,'Cross tenant')`, [crypto.randomUUID(), ROW.contactB])).rejects.toThrow(
        /not_found_or_denied/,
      );
    });
  });

  it('denies add_note to an anonymous caller (RPC execute revoked)', async () => {
    await asAnon(db, async (q) => {
      await expect(q(`select add_note($1,$2,'Anon')`, [crypto.randomUUID(), ROW.contactA])).rejects.toThrow();
    });
  });
});

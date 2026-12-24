// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshDb, asUser, asAnon, U, LOC, ROW } from './harness';

/**
 * associate_contact / unlink_association (SIXTH-642, SX-DESIGN-MERGE-001) —
 * proven against the REAL migration (0010) under pglite with RLS enforced.
 * Association is reversible, keeps both contact rows unchanged (never a
 * merge), is idempotent, and is authorized server-side.
 */
let db: PGlite;
beforeEach(async () => {
  db = await freshDb();
});
afterEach(async () => {
  await db.close();
});

type Q = (text: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
const one = async <T>(q: Q, text: string, params: unknown[] = []) => (await q(text, params)).rows[0] as T;

async function newInquiry(): Promise<string> {
  return asUser(db, U.aFront, async (q) => {
    const r = await one<{ id: string }>(
      q,
      `select intake_inquiry($1,$2,'New','Lead','555-0009',null,'web_form','opted_in') id`,
      [crypto.randomUUID(), LOC.creekside],
    );
    return r.id;
  });
}

const contactsSnapshot = () =>
  asUser(db, U.aAdmin, async (q) =>
    JSON.stringify((await q(`select * from contacts order by id`)).rows),
  );

const liveLinks = (userId: string) =>
  asUser(db, userId, async (q) =>
    (await q(`select id, inquiry_id, person_id from contact_associations where unlinked_at is null`)).rows,
  );

describe('associate_contact', () => {
  it('links an inquiry to a person, leaves both contacts unchanged, and logs it on both', async () => {
    const inquiry = await newInquiry();
    const before = await contactsSnapshot();
    const id = await asUser(db, U.aFront, async (q) =>
      (await one<{ id: string }>(q, `select associate_contact($1,$2,$3) id`, [crypto.randomUUID(), inquiry, ROW.contactA])).id,
    );
    expect(id).toBeTruthy();
    expect(await contactsSnapshot()).toBe(before);
    expect(await liveLinks(U.aFront)).toEqual([{ id, inquiry_id: inquiry, person_id: ROW.contactA }]);
    const acts = await asUser(db, U.aFront, async (q) =>
      (await q(`select contact_id, summary from activities where kind = 'association' `)).rows,
    );
    expect(acts).toHaveLength(2);
    expect(acts).toEqual(expect.arrayContaining([
      { contact_id: ROW.contactA, summary: 'Linked to an inquiry' },
      { contact_id: inquiry, summary: 'Linked to Ada Alpha' },
    ]));
  });

  it('is idempotent: same key twice, or re-linking a live pair, gives one link', async () => {
    const inquiry = await newInquiry();
    const key = crypto.randomUUID();
    const call = (k: string) =>
      asUser(db, U.aFront, async (q) =>
        (await one<{ id: string }>(q, `select associate_contact($1,$2,$3) id`, [k, inquiry, ROW.contactA])).id,
      );
    const a = await call(key);
    expect(await call(key)).toBe(a);
    expect(await call(crypto.randomUUID())).toBe(a);
    expect(await liveLinks(U.aFront)).toHaveLength(1);
  });

  it('rejects linking a record to itself and linking from a non-inquiry', async () => {
    const inquiry = await newInquiry();
    await asUser(db, U.aFront, async (q) => {
      await expect(q(`select associate_contact($1,$2,$2)`, [crypto.randomUUID(), inquiry])).rejects.toThrow(/invalid_self_link/);
    });
    await asUser(db, U.aAdmin, async (q) => {
      await q(`update contacts set type = 'patient' where id = $1`, [inquiry]);
    });
    await asUser(db, U.aFront, async (q) => {
      await expect(
        q(`select associate_contact($1,$2,$3)`, [crypto.randomUUID(), inquiry, ROW.contactA]),
      ).rejects.toThrow(/invalid_not_inquiry/);
    });
  });

  it('denies a role without the patients module, a cross-tenant person, and anon', async () => {
    const inquiry = await newInquiry();
    await asUser(db, U.aMkt, async (q) => {
      await expect(q(`select associate_contact($1,$2,$3)`, [crypto.randomUUID(), inquiry, ROW.contactA])).rejects.toThrow(/module_denied/);
    });
    await asUser(db, U.aFront, async (q) => {
      await expect(q(`select associate_contact($1,$2,$3)`, [crypto.randomUUID(), inquiry, ROW.contactB])).rejects.toThrow(/not_found_or_denied/);
    });
    await asAnon(db, async (q) => {
      await expect(q(`select associate_contact($1,$2,$3)`, [crypto.randomUUID(), inquiry, ROW.contactA])).rejects.toThrow();
    });
    expect(await liveLinks(U.aFront)).toEqual([]);
  });

  it('cannot be written directly through the table API', async () => {
    const inquiry = await newInquiry();
    await asUser(db, U.aFront, async (q) => {
      await expect(
        q(`insert into contact_associations (workspace_id, inquiry_id, person_id)
           values ('a0000000-0000-0000-0000-000000000000', $1, $2)`, [inquiry, ROW.contactA]),
      ).rejects.toThrow();
    });
  });

  it('is invisible to another tenant', async () => {
    const inquiry = await newInquiry();
    await asUser(db, U.aFront, (q) => q(`select associate_contact($1,$2,$3)`, [crypto.randomUUID(), inquiry, ROW.contactA]));
    expect(await liveLinks(U.bFront)).toEqual([]);
  });
});

describe('unlink_association', () => {
  it('removes the link, keeps both contacts, is idempotent, and allows re-linking', async () => {
    const inquiry = await newInquiry();
    const id = await asUser(db, U.aFront, async (q) =>
      (await one<{ id: string }>(q, `select associate_contact($1,$2,$3) id`, [crypto.randomUUID(), inquiry, ROW.contactA])).id,
    );
    const before = await contactsSnapshot();
    await asUser(db, U.aFront, (q) => q(`select unlink_association($1)`, [id]));
    await asUser(db, U.aFront, (q) => q(`select unlink_association($1)`, [id]));
    expect(await contactsSnapshot()).toBe(before);
    expect(await liveLinks(U.aFront)).toEqual([]);
    const removed = await asUser(db, U.aFront, async (q) =>
      (await q(`select count(*)::int c from activities where kind = 'association' and summary = 'Link removed'`)).rows[0],
    );
    expect(removed).toEqual({ c: 2 });

    const again = await asUser(db, U.aFront, async (q) =>
      (await one<{ id: string }>(q, `select associate_contact($1,$2,$3) id`, [crypto.randomUUID(), inquiry, ROW.contactA])).id,
    );
    expect(again).not.toBe(id);
  });

  it('denies a role without the patients module and a cross-tenant caller', async () => {
    const inquiry = await newInquiry();
    const id = await asUser(db, U.aFront, async (q) =>
      (await one<{ id: string }>(q, `select associate_contact($1,$2,$3) id`, [crypto.randomUUID(), inquiry, ROW.contactA])).id,
    );
    await asUser(db, U.aMkt, async (q) => {
      await expect(q(`select unlink_association($1)`, [id])).rejects.toThrow(/module_denied/);
    });
    await asUser(db, U.bFront, async (q) => {
      await expect(q(`select unlink_association($1)`, [id])).rejects.toThrow(/not_found_or_denied/);
    });
    expect(await liveLinks(U.aFront)).toHaveLength(1);
  });
});

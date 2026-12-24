// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshDb, U, LOC, ROW } from './harness';
import {
  intakeInquiry,
  moveStage,
  listContacts,
  getMyMembership,
  listLocations,
  associateContact,
  unlinkAssociation,
  listAssociations,
  PermissionError,
  ConflictError,
} from '../../src/lib/backend/adapter';
import type { BackendClient, PostgrestResponse, SelectBuilder } from '../../src/lib/backend/client';
import type { NewInquiryInput } from '../../src/lib/actions';

/**
 * Integration proof: the REAL adapter (adapter.ts) driven against the REAL
 * migrations + RLS (pglite), through a BackendClient that executes as a given
 * authenticated user. This exercises adapter -> mappers -> SQL -> RLS end to
 * end, so cross-tenant/location/module denial is proven *through the adapter*,
 * not just via raw SQL. No Docker, no live Supabase, synthetic data only.
 */

/** A BackendClient backed by pglite, running every call as `userId`. */
function pgliteClient(db: PGlite, userId: string): BackendClient {
  async function run(sql: string, params: unknown[] = []) {
    await db.exec(`set role postgres;`);
    await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId]);
    await db.exec(`set role app_user;`);
    try {
      return (await db.query(sql, params)) as { rows: unknown[] };
    } finally {
      await db.exec(`set role postgres;`);
    }
  }

  function errOf(e: unknown) {
    const anyE = e as { message?: string; code?: string };
    return { message: anyE.message ?? String(e), code: anyE.code };
  }

  return {
    rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<PostgrestResponse<T>> {
      const keys = Object.keys(args);
      const named = keys.map((k, i) => `${k} := $${i + 1}`).join(', ');
      const vals = keys.map((k) => args[k]);
      return (async () => {
        try {
          const r = await run(`select ${fn}(${named}) as v`, vals);
          const v = (r.rows[0] as { v: unknown } | undefined)?.v ?? null;
          return { data: v as T, error: null };
        } catch (e) {
          return { data: null, error: errOf(e) };
        }
      })();
    },
    from(table: string) {
      return {
        select<T>(): SelectBuilder<T> {
          const eqs: [string, unknown][] = [];
          let orderClause = '';
          const builder = {
            eq(col: string, val: unknown) {
              eqs.push([col, val]);
              return builder;
            },
            order(col: string, opts?: { ascending?: boolean }) {
              orderClause = ` order by ${col} ${opts?.ascending === false ? 'desc' : 'asc'}`;
              return builder;
            },
            then(resolve: (r: PostgrestResponse<T[]>) => unknown) {
              const where = eqs.length
                ? ' where ' + eqs.map(([c], i) => `${c} = $${i + 1}`).join(' and ')
                : '';
              const vals = eqs.map(([, v]) => v);
              return (async () => {
                try {
                  const r = await run(`select * from ${table}${where}${orderClause}`, vals);
                  resolve({ data: r.rows as T[], error: null });
                } catch (e) {
                  resolve({ data: null, error: errOf(e) });
                }
              })();
            },
          } as unknown as SelectBuilder<T>;
          return builder;
        },
      };
    },
  };
}

const input = (over: Partial<NewInquiryInput> = {}): NewInquiryInput => ({
  locationId: LOC.creekside,
  firstName: 'Casey',
  lastName: 'Newlead',
  phone: '555-2200',
  email: '',
  source: 'web_form',
  consent: 'opted_in',
  ...over,
});

let db: PGlite;
beforeEach(async () => {
  db = await freshDb();
});
afterEach(async () => {
  await db.close();
});

describe('adapter.listContacts (through RLS)', () => {
  it('tenant A admin sees only tenant A contacts', async () => {
    const rows = await listContacts(pgliteClient(db, U.aAdmin));
    const ids = rows.map((c) => c.id);
    expect(ids).toContain(ROW.contactA);
    expect(ids).not.toContain(ROW.contactB);
  });

  it('tenant B user sees only tenant B contacts (no cross-tenant leak)', async () => {
    const rows = await listContacts(pgliteClient(db, U.bFront));
    const ids = rows.map((c) => c.id);
    expect(ids).toContain(ROW.contactB);
    expect(ids).not.toContain(ROW.contactA);
  });

  it('a role without the patients module sees nothing', async () => {
    const rows = await listContacts(pgliteClient(db, U.aMkt));
    expect(rows).toHaveLength(0);
  });

  it('maps stage + pipelineEntryId from the read model', async () => {
    const rows = await listContacts(pgliteClient(db, U.aAdmin));
    const a = rows.find((c) => c.id === ROW.contactA)!;
    expect(a.stage).toBe('new');
    expect(a.pipelineEntryId).toBe(ROW.entryA);
    expect(a.outcome).toBeNull();
  });
});

describe('adapter.intakeInquiry (through the RPC)', () => {
  it('creates a contact and it appears in the tenant-scoped list', async () => {
    const client = pgliteClient(db, U.aFront);
    const id = await intakeInquiry(input(), crypto.randomUUID(), client);
    expect(id).toBeTruthy();
    const rows = await listContacts(client);
    expect(rows.map((c) => c.id)).toContain(id);
  });

  it('is idempotent: same key twice => one record, same id', async () => {
    const client = pgliteClient(db, U.aFront);
    const key = crypto.randomUUID();
    const before = (await listContacts(client)).length;
    const id1 = await intakeInquiry(input(), key, client);
    const id2 = await intakeInquiry(input(), key, client);
    expect(id1).toBe(id2);
    expect((await listContacts(client)).length).toBe(before + 1);
  });

  it('denies intake for a role without the patients module (PermissionError)', async () => {
    await expect(
      intakeInquiry(input(), crypto.randomUUID(), pgliteClient(db, U.aMkt)),
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it('denies intake in a location outside the caller grant (PermissionError)', async () => {
    await expect(
      intakeInquiry(input({ locationId: LOC.researchForest }), crypto.randomUUID(), pgliteClient(db, U.aFront)),
    ).rejects.toBeInstanceOf(PermissionError);
  });
});

describe('adapter.moveStage (through the RPC)', () => {
  it('advances the entry stage for an authorized user', async () => {
    const client = pgliteClient(db, U.aAdmin);
    await moveStage(ROW.entryA, 'contacted', null, client);
    const a = (await listContacts(client)).find((c) => c.id === ROW.contactA)!;
    expect(a.stage).toBe('contacted');
  });

  it('denies move_stage for a role without the patients module', async () => {
    await expect(
      moveStage(ROW.entryA, 'contacted', null, pgliteClient(db, U.aMkt)),
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it('accepts a move when the expected version matches the read-model version', async () => {
    const client = pgliteClient(db, U.aAdmin);
    const before = (await listContacts(client)).find((c) => c.id === ROW.contactA)!;
    await moveStage(ROW.entryA, 'contacted', before.pipelineEntryVersion ?? 0, client);
    const after = (await listContacts(client)).find((c) => c.id === ROW.contactA)!;
    expect(after.stage).toBe('contacted');
    // The version advanced, so a repeat with the stale version must conflict.
    await expect(
      moveStage(ROW.entryA, 'booked', before.pipelineEntryVersion ?? 0, client),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('rejects a stale expected version (optimistic concurrency) as ConflictError', async () => {
    const client = pgliteClient(db, U.aAdmin);
    const current = (await listContacts(client)).find((c) => c.id === ROW.contactA)!;
    const stale = (current.pipelineEntryVersion ?? 0) + 99;
    await expect(
      moveStage(ROW.entryA, 'contacted', stale, client),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});

describe('adapter.getMyMembership / listLocations (session bootstrap)', () => {
  it('returns the caller own membership + role modules', async () => {
    const m = await getMyMembership(pgliteClient(db, U.aFront));
    expect(m).not.toBeNull();
    expect(m!.role_key).toBe('front_office');
    expect(m!.modules).toContain('patients');
    expect(m!.all_locations).toBe(false);
    expect(m!.location_ids).toContain(LOC.creekside);
  });

  it('lists only the caller tenant locations', async () => {
    const locs = await listLocations(pgliteClient(db, U.aFront));
    const ids = locs.map((l) => l.id);
    expect(ids).toContain(LOC.creekside);
    expect(ids).toContain(LOC.researchForest);
    expect(ids).not.toContain(LOC.downtown);
  });
});

describe('adapter association (through the RPCs + RLS)', () => {
  it('links, lists, and unlinks; another tenant never sees the link', async () => {
    const front = pgliteClient(db, U.aFront);
    const inquiryId = await intakeInquiry(input(), crypto.randomUUID(), front);
    const id = await associateContact(inquiryId, ROW.contactA, crypto.randomUUID(), front);
    expect(await listAssociations(front)).toEqual([
      expect.objectContaining({ id, inquiryId, personId: ROW.contactA }),
    ]);
    expect(await listAssociations(pgliteClient(db, U.bFront))).toEqual([]);
    await unlinkAssociation(id, front);
    expect(await listAssociations(front)).toEqual([]);
  });

  it('maps a module denial to PermissionError', async () => {
    const inquiryId = await intakeInquiry(input(), crypto.randomUUID(), pgliteClient(db, U.aFront));
    await expect(
      associateContact(inquiryId, ROW.contactA, crypto.randomUUID(), pgliteClient(db, U.aMkt)),
    ).rejects.toBeInstanceOf(PermissionError);
  });
});

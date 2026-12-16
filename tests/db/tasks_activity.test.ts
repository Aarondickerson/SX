// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshDb, asUser, asAnon, U, LOC, ROW } from './harness';

/**
 * Tasks + Activity server-of-record (U01/U02) — proven against the REAL
 * migrations (0007) under pglite with RLS enforced: read-model tenant/location
 * scoping, idempotent + authorization-checked create_task, append-only
 * set_task_status, and least-privilege RPC EXECUTE (anon denied).
 */
let db: PGlite;
beforeEach(async () => {
  db = await freshDb();
});
afterEach(async () => {
  await db.close();
});

describe('task_board / activity_feed read models', () => {
  it('scopes tasks to the caller tenant (A admin sees A, not B)', async () => {
    const titles = await asUser(db, U.aAdmin, async (q) => {
      const r = await q(`select title from task_board order by title`);
      return r.rows.map((x) => (x as { title: string }).title);
    });
    expect(titles).toContain('Call Ada back');
    expect(titles).not.toContain('Email Bob');
  });

  it('scopes tasks to the other tenant (B front sees B, not A)', async () => {
    const titles = await asUser(db, U.bFront, async (q) => {
      const r = await q(`select title from task_board order by title`);
      return r.rows.map((x) => (x as { title: string }).title);
    });
    expect(titles).toContain('Email Bob');
    expect(titles).not.toContain('Call Ada back');
  });

  it('enforces location scope: a user with no location grant sees no tasks', async () => {
    // marketing has all_locations=false and no location_ids => zero scope.
    const rows = await asUser(db, U.aMkt, (q) => q(`select id from task_board`));
    expect(rows.rows.length).toBe(0);
  });

  it('exposes the contact name join and completion fields', async () => {
    const row = await asUser(db, U.aFront, async (q) => {
      const r = await q(`select contact_first_name, status, completed_at from task_board where id = $1`, [
        ROW.taskA,
      ]);
      return r.rows[0] as { contact_first_name: string; status: string; completed_at: string | null };
    });
    expect(row.contact_first_name).toBe('Ada');
    expect(row.status).toBe('open');
    expect(row.completed_at).toBeNull();
  });

  it('activity_feed is tenant-scoped', async () => {
    const summaries = await asUser(db, U.bFront, async (q) => {
      const r = await q(`select summary from activity_feed`);
      return r.rows.map((x) => (x as { summary: string }).summary);
    });
    expect(summaries).toContain('Task created: Email Bob');
    expect(summaries).not.toContain('Task created: Call Ada back');
  });
});

describe('create_task', () => {
  const countTasksA = async () => {
    const r = await asUser(db, U.aAdmin, (q) =>
      q(`select count(*)::int c from tasks where workspace_id = 'a0000000-0000-0000-0000-000000000000'`),
    );
    return (r.rows[0] as { c: number }).c;
  };

  it('creates a task + a task_created activity atomically', async () => {
    const id = await asUser(db, U.aFront, async (q) => {
      const r = await q(`select create_task($1,$2,'Follow up with Ada','followup',null) id`, [
        crypto.randomUUID(),
        ROW.contactA,
      ]);
      return (r.rows[0] as { id: string }).id;
    });
    expect(id).toBeTruthy();
    const act = await asUser(db, U.aFront, (q) =>
      q(`select summary from activities where contact_id = $1 and kind = 'task_created'`, [ROW.contactA]),
    );
    expect(act.rows.some((x) => (x as { summary: string }).summary === 'Task created: Follow up with Ada')).toBe(
      true,
    );
  });

  it('is idempotent: same key twice => one task, same id', async () => {
    const key = crypto.randomUUID();
    const call = () =>
      asUser(db, U.aFront, async (q) => {
        const r = await q(`select create_task($1,$2,'Dup task','followup',null) id`, [key, ROW.contactA]);
        return (r.rows[0] as { id: string }).id;
      });
    const before = await countTasksA();
    const id1 = await call();
    const id2 = await call();
    expect(id1).toBe(id2);
    expect(await countTasksA()).toBe(before + 1);
  });

  it('denies create_task for a role without the patients module', async () => {
    const before = await countTasksA();
    await asUser(db, U.aMkt, async (q) => {
      await expect(
        q(`select create_task($1,$2,'No module','followup',null)`, [crypto.randomUUID(), ROW.contactA]),
      ).rejects.toThrow(/module_denied/);
    });
    expect(await countTasksA()).toBe(before);
  });

  it('denies create_task against a cross-tenant contact', async () => {
    const before = await countTasksA();
    await asUser(db, U.aFront, async (q) => {
      await expect(
        q(`select create_task($1,$2,'Cross tenant','followup',null)`, [crypto.randomUUID(), ROW.contactB]),
      ).rejects.toThrow(/not_found_or_denied/);
    });
    expect(await countTasksA()).toBe(before);
  });

  it('rejects an empty title', async () => {
    await asUser(db, U.aFront, async (q) => {
      await expect(
        q(`select create_task($1,$2,'   ','followup',null)`, [crypto.randomUUID(), ROW.contactA]),
      ).rejects.toThrow(/missing_title/);
    });
  });

  it('rejects an invalid kind', async () => {
    await asUser(db, U.aFront, async (q) => {
      await expect(
        q(`select create_task($1,$2,'Bad kind','nope',null)`, [crypto.randomUUID(), ROW.contactA]),
      ).rejects.toThrow(/invalid_kind/);
    });
  });

  it('denies create_task to an anonymous caller (RPC execute revoked)', async () => {
    await asAnon(db, async (q) => {
      await expect(
        q(`select create_task($1,$2,'Anon','followup',null)`, [crypto.randomUUID(), ROW.contactA]),
      ).rejects.toThrow();
    });
  });
});

describe('set_task_status', () => {
  it('marks done (sets completed_at + logs task_completed), then reopens', async () => {
    await asUser(db, U.aFront, async (q) => {
      await q(`select set_task_status($1, true)`, [ROW.taskA]);
      const done = await q(`select status, completed_at from tasks where id = $1`, [ROW.taskA]);
      const d = done.rows[0] as { status: string; completed_at: string | null };
      expect(d.status).toBe('done');
      expect(d.completed_at).not.toBeNull();
      const act = await q(
        `select summary from activities where kind = 'task_completed' and summary = 'Task completed: Call Ada back'`,
      );
      expect(act.rows.length).toBe(1);

      await q(`select set_task_status($1, false)`, [ROW.taskA]);
      const open = await q(`select status, completed_at from tasks where id = $1`, [ROW.taskA]);
      const o = open.rows[0] as { status: string; completed_at: string | null };
      expect(o.status).toBe('open');
      expect(o.completed_at).toBeNull();
      const reopen = await q(
        `select summary from activities where summary = 'Task reopened: Call Ada back'`,
      );
      expect(reopen.rows.length).toBe(1);
    });
  });

  it('denies set_task_status on a cross-tenant task', async () => {
    await asUser(db, U.aFront, async (q) => {
      await expect(q(`select set_task_status($1, true)`, [ROW.taskB])).rejects.toThrow(/not_found_or_denied/);
    });
  });

  it('denies set_task_status for a role without the patients module (D2)', async () => {
    // Pre-existing gap fixed in 0009: toggling a task now requires the module,
    // like every sibling write RPC.
    await asUser(db, U.aMkt, async (q) => {
      await expect(q(`select set_task_status($1, true)`, [ROW.taskA])).rejects.toThrow(/module_denied/);
    });
    // The task is untouched.
    const s = await asUser(db, U.aFront, (q) =>
      q(`select status from tasks where id = $1`, [ROW.taskA]),
    );
    expect((s.rows[0] as { status: string }).status).toBe('open');
  });

  it('denies set_task_status to an anonymous caller (RPC execute revoked)', async () => {
    await asAnon(db, async (q) => {
      await expect(q(`select set_task_status($1, true)`, [ROW.taskA])).rejects.toThrow();
    });
  });
});

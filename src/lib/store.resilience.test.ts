import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Regression for the internal-alpha crash: a stale/partial/corrupt persisted
 * demo store (e.g. from an earlier build) must never be trusted, because a
 * missing collection crashes selectors (`.filter`/`.map` on undefined) and,
 * with no error boundary, blanks the whole app. `load()` must reseed instead.
 */
const KEY = 'wfd-connect:db:v2';

describe('demo store resilience (load guard)', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  it('reseeds when the persisted store is partial (missing collections)', async () => {
    localStorage.setItem(KEY, JSON.stringify({ contacts: [], tasks: [] }));
    const { storeApi } = await import('./store');
    const db = storeApi.snapshot();
    expect(Array.isArray(db.campaigns)).toBe(true);
    expect(Array.isArray(db.appointments)).toBe(true);
    expect(Array.isArray(db.activities)).toBe(true);
    expect(Array.isArray(db.notes)).toBe(true);
    // Reseeded (not the empty stale object).
    expect(db.contacts.length).toBeGreaterThan(0);
  });

  it('reseeds when the persisted store is corrupt JSON', async () => {
    localStorage.setItem(KEY, '{ not valid json');
    const { storeApi } = await import('./store');
    expect(Array.isArray(storeApi.snapshot().campaigns)).toBe(true);
  });

  it('reseeds when a collection is present but the wrong type', async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        contacts: [],
        tasks: [],
        notes: [],
        activities: [],
        appointments: [],
        campaigns: 'nope',
      }),
    );
    const { storeApi } = await import('./store');
    expect(Array.isArray(storeApi.snapshot().campaigns)).toBe(true);
  });

  it('trusts a well-formed persisted store', async () => {
    const valid = {
      contacts: [],
      tasks: [],
      notes: [],
      activities: [],
      appointments: [],
      campaigns: [],
    };
    localStorage.setItem(KEY, JSON.stringify(valid));
    const { storeApi } = await import('./store');
    // Kept as-is (empty), not overwritten with the seed.
    expect(storeApi.snapshot().contacts).toEqual([]);
    expect(storeApi.snapshot().campaigns).toEqual([]);
  });
});

describe('demo store snapshot', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  it('publishes a new snapshot on every write so subscribers re-render', async () => {
    const { storeApi } = await import('./store');
    const before = storeApi.snapshot();
    const task = before.tasks[0];
    storeApi.patchTask(task.id, { status: 'done' });
    const after = storeApi.snapshot();
    expect(after).not.toBe(before);
    expect(after.tasks.find((t) => t.id === task.id)?.status).toBe('done');
  });
});

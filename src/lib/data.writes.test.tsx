import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Task } from './types';

/**
 * Write-hook contracts for U02 operations C/D/E (useCreateTask, useSetTaskStatus,
 * useAddNote). Drives the real hooks with a mocked backend to prove:
 *  - stable-key idempotency (reuse on retry, rotate after success) for C + E;
 *  - optimistic-with-revert for the task toggle (D).
 */
const h = vi.hoisted(() => ({
  createKeys: [] as string[],
  noteKeys: [] as string[],
  setCalls: [] as { id: string; done: boolean }[],
  failNext: false,
}));

vi.mock('./backend/env', () => ({ isSupabaseBackend: () => true }));
vi.mock('./session', () => ({ useSession: () => ({ user: { id: 'u1' }, locationId: 'all' }) }));
vi.mock('./backend', () => ({
  PermissionError: class PermissionError extends Error {},
  intakeInquiry: vi.fn(async () => 'contact-1'),
  listContacts: vi.fn(async () => []),
  moveStage: vi.fn(async () => {}),
  createTask: vi.fn(async (_input: unknown, key: string) => {
    h.createKeys.push(key);
    if (h.failNext) {
      h.failNext = false;
      throw new Error('network lost');
    }
    return 'task-1';
  }),
  setTaskStatus: vi.fn(async (id: string, done: boolean) => {
    h.setCalls.push({ id, done });
    if (h.failNext) {
      h.failNext = false;
      throw new Error('boom');
    }
  }),
  addNote: vi.fn(async (_input: unknown, key: string) => {
    h.noteKeys.push(key);
    if (h.failNext) {
      h.failNext = false;
      throw new Error('network lost');
    }
    return 'activity-1';
  }),
}));

import { useCreateTask, useSetTaskStatus, useAddNote } from './data';

function makeWrapper() {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { qc, wrapper };
}

const task = (over: Partial<Task> = {}): Task => ({
  id: 't1',
  contactId: 'c1',
  locationId: 'loc1',
  title: 'Call back',
  kind: 'call',
  dueAt: '',
  status: 'open',
  createdAt: '2026-01-01T00:00:00Z',
  ...over,
});

beforeEach(() => {
  h.createKeys.length = 0;
  h.noteKeys.length = 0;
  h.setCalls.length = 0;
  h.failNext = false;
});

describe('useCreateTask idempotency', () => {
  const input = { contactId: 'c1', locationId: 'loc1', title: 'Follow up', kind: 'followup' as const, dueAt: '' };

  it('reuses the key on a retry after a lost response, rotates after success', async () => {
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useCreateTask(), { wrapper });
    h.failNext = true;
    await act(async () => {
      await expect(result.current.create(input)).rejects.toThrow(/network/);
    });
    await act(async () => {
      await result.current.create(input);
    });
    await act(async () => {
      await result.current.create(input);
    });
    expect(h.createKeys).toHaveLength(3);
    expect(h.createKeys[0]).toBe(h.createKeys[1]); // retry reused the key
    expect(h.createKeys[1]).not.toBe(h.createKeys[2]); // fresh key after success
  });
});

describe('useAddNote idempotency', () => {
  it('reuses the key on a retry after a lost response', async () => {
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useAddNote(), { wrapper });
    h.failNext = true;
    await act(async () => {
      await expect(result.current.add('c1', 'Left a voicemail')).rejects.toThrow(/network/);
    });
    await act(async () => {
      await result.current.add('c1', 'Left a voicemail');
    });
    expect(h.noteKeys).toHaveLength(2);
    expect(h.noteKeys[0]).toBe(h.noteKeys[1]);
  });
});

describe('useSetTaskStatus optimistic toggle (D)', () => {
  it('flips the cached task immediately and keeps it on success', async () => {
    const { qc, wrapper } = makeWrapper();
    qc.setQueryData(['tasks', 'board'], [task()]);
    const { result } = renderHook(() => useSetTaskStatus(), { wrapper });
    await act(async () => {
      await result.current.setStatus(task(), true);
    });
    const after = qc.getQueryData<Task[]>(['tasks', 'board']);
    expect(after?.[0].status).toBe('done');
    expect(h.setCalls).toEqual([{ id: 't1', done: true }]);
  });

  it('reverts the optimistic flip when the server rejects', async () => {
    const { qc, wrapper } = makeWrapper();
    qc.setQueryData(['tasks', 'board'], [task()]);
    const { result } = renderHook(() => useSetTaskStatus(), { wrapper });
    h.failNext = true;
    await act(async () => {
      await expect(result.current.setStatus(task(), true)).rejects.toThrow();
    });
    const after = qc.getQueryData<Task[]>(['tasks', 'board']);
    expect(after?.[0].status).toBe('open'); // rolled back — no unconfirmed "done"
  });

  it('leaves the cache untouched while the write is in flight when optimistic is off', async () => {
    const { qc, wrapper } = makeWrapper();
    qc.setQueryData(['tasks', 'board'], [task()]);
    let release!: () => void;
    const { setTaskStatus } = await import('./backend');
    vi.mocked(setTaskStatus).mockImplementationOnce(
      (id: string, done: boolean) =>
        new Promise<void>((r) => {
          h.setCalls.push({ id, done });
          release = r;
        }),
    );
    const { result } = renderHook(() => useSetTaskStatus({ optimistic: false }), { wrapper });
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.setStatus(task(), true);
    });
    await waitFor(() => expect(h.setCalls).toEqual([{ id: 't1', done: true }]));
    expect(qc.getQueryData<Task[]>(['tasks', 'board'])?.[0].status).toBe('open');
    await act(async () => {
      release();
      await pending;
    });
  });
});

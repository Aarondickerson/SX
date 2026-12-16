import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * Finding M4: the intake idempotency key must be stable per logical submission
 * so a retry after a lost response cannot create a duplicate. These tests drive
 * the real useIntakeInquiry hook with a mocked backend that records the key it
 * receives on each call.
 */
const h = vi.hoisted(() => ({ keys: [] as string[], failNext: false }));

vi.mock('./backend/env', () => ({ isSupabaseBackend: () => true }));
vi.mock('./backend', () => ({
  PermissionError: class PermissionError extends Error {},
  intakeInquiry: vi.fn(async (_input: unknown, key: string) => {
    h.keys.push(key);
    if (h.failNext) {
      h.failNext = false;
      throw new Error('network lost');
    }
    return 'contact-123';
  }),
  listContacts: vi.fn(async () => []),
  moveStage: vi.fn(async () => {}),
}));

import { useIntakeInquiry } from './data';
import type { NewInquiryInput } from './actions';

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const input: NewInquiryInput = {
  locationId: 'loc-1',
  firstName: 'Casey',
  lastName: 'Newlead',
  phone: '555-2200',
  email: '',
  source: 'web_form',
  consent: 'opted_in',
};

beforeEach(() => {
  h.keys.length = 0;
  h.failNext = false;
});

describe('useIntakeInquiry idempotency key (M4)', () => {
  it('reuses the same key on a retry after a lost response', async () => {
    const { result } = renderHook(() => useIntakeInquiry(), { wrapper });
    h.failNext = true;
    await act(async () => {
      await expect(result.current.submit(input)).rejects.toThrow(/network/);
    });
    await act(async () => {
      await result.current.submit(input);
    });
    expect(h.keys).toHaveLength(2);
    expect(h.keys[0]).toBe(h.keys[1]);
  });

  it('rotates to a fresh key after a confirmed success', async () => {
    const { result } = renderHook(() => useIntakeInquiry(), { wrapper });
    await act(async () => {
      await result.current.submit(input);
    });
    await act(async () => {
      await result.current.submit(input);
    });
    expect(h.keys).toHaveLength(2);
    expect(h.keys[0]).not.toBe(h.keys[1]);
  });
});

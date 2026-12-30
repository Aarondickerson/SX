import { useCallback, useEffect, useRef, useState } from 'react';
import { useAnnouncer, type WritePhase } from '@px/design-system';
import { faults, simulate } from '@px/prototype-data';

/** Fault names the Prototype data page can arm. */
export const OPS = { load: 'business.load', save: 'business.save', pms: 'business.pms' } as const;

/** Fault name for the next load of one page, keyed like `useLoad` (for example `customers`). */
export const loadOp = (page: string) => `${OPS.load}:${page}`;

/**
 * Simulated read for a screen: shows loading, then content or an error with
 * retry. Real data is local; the delay and failures exist to show the states.
 */
export function useLoad(key: string) {
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  // One request per key and attempt, so a re-run effect (StrictMode) reuses it instead of firing twice.
  const inflight = useRef<{ id: string; p: Promise<boolean> } | null>(null);
  useEffect(() => {
    let live = true;
    const id = `${key}:${attempt}`;
    if (inflight.current?.id !== id) {
      setPhase('loading');
      const op = faults.pending(loadOp(key)) > 0 ? loadOp(key) : OPS.load;
      inflight.current = { id, p: simulate(op, () => true, faults.latency > 350 ? faults.latency : 260) };
    }
    inflight.current.p.then(
      () => live && setPhase('ready'),
      () => live && setPhase('error'),
    );
    return () => {
      live = false;
    };
  }, [key, attempt]);
  return { phase, retry: () => setAttempt((n) => n + 1) };
}

/**
 * Simulated write. Success is announced only after the write resolves (no
 * optimistic "done"); on failure nothing changed and the same call can be
 * retried, reusing any idempotency key the caller passed to the action.
 */
export function useWrite() {
  const { announce } = useAnnouncer();
  const [phase, setPhase] = useState<WritePhase>('idle');
  const [error, setError] = useState<string | null>(null);
  const last = useRef<(() => Promise<unknown>) | null>(null);

  const run = useCallback(
    async <T,>(fn: () => T, opts: { success?: string | ((r: T) => string); op?: string } = {}): Promise<T | undefined> => {
      const attempt = async () => {
        setPhase('saving');
        setError(null);
        try {
          const r = await simulate(opts.op ?? OPS.save, fn);
          setPhase('saved');
          const msg = typeof opts.success === 'function' ? opts.success(r) : opts.success;
          if (msg) announce(msg, { tone: 'good' });
          return r;
        } catch (e) {
          setPhase('failed');
          const msg = opts.op === OPS.pms ? "The practice system didn't respond. Nothing was sent." : "Couldn't save — nothing changed.";
          setError(msg);
          announce(msg, { politeness: 'assertive', tone: 'bad' });
          void e;
          return undefined;
        }
      };
      last.current = attempt;
      return attempt();
    },
    [announce],
  );

  const retry = useCallback(() => last.current?.(), []);
  const reset = useCallback(() => {
    setPhase('idle');
    setError(null);
  }, []);
  return { run, phase, error, retry, reset, busy: phase === 'saving' };
}

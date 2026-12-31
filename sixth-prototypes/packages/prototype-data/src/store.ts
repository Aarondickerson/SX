import { useSyncExternalStore } from 'react';

/**
 * Namespaced local persistence for one prototype app. Every key lives under
 * `sixth.px.<app>.` so the two apps (and the real app on its own origin) never
 * collide, and reset only clears its own namespace. Synthetic data only.
 */

export type AppNamespace = 'business' | 'personal';

export interface StoreMeta {
  version: number;
  seededAt: string;
  /** Set when stored data was unreadable and the seed was restored. */
  recoveredAt?: string;
}

export interface LocalStore<S extends object> {
  readonly namespace: string;
  readonly stateKey: string;
  getState(): S;
  setState(update: Partial<S> | ((s: S) => S)): void;
  subscribe(listener: () => void): () => void;
  /** Restores the seed and clears every key in this app's namespace. */
  reset(): void;
  meta(): StoreMeta;
  /** Result id recorded for an idempotency key, if that request already ran. */
  seenIdempotencyKey(key: string): string | undefined;
  rememberIdempotencyKey(key: string, resultId: string): void;
  /** Why the most recent write did not reach storage (for example `quota`), or null when it did. */
  lastWriteError(): StoreWriteError | null;
}

export type StoreWriteError = 'quota' | 'unavailable';

/**
 * What happens to a change that storage refuses. `keep-in-memory` (the default)
 * keeps it until reload; `roll-back` restores the last saved state so the screen
 * never shows a change that will vanish.
 */
export type WriteFailurePolicy = 'keep-in-memory' | 'roll-back';

export function namespaceFor(app: AppNamespace): string {
  return `sixth.px.${app}.`;
}

function safeStorage(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = '__px_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function createLocalStore<S extends object>(opts: { app: AppNamespace; version: number; seed: () => S; onWriteFailure?: WriteFailurePolicy }): LocalStore<S> {
  const namespace = namespaceFor(opts.app);
  const stateKey = `${namespace}v${opts.version}.state`;
  const metaKey = `${namespace}v${opts.version}.meta`;
  const idemKey = `${namespace}v${opts.version}.idempotency`;
  const storage = safeStorage();
  const listeners = new Set<() => void>();

  let meta: StoreMeta;
  let state: S;
  let idem: Record<string, string> = {};
  let writeError: StoreWriteError | null = null;

  /** Returns false when storage refused the write. */
  const writeAll = (): boolean => {
    if (!storage) return true;
    try {
      storage.setItem(stateKey, JSON.stringify(state));
      storage.setItem(metaKey, JSON.stringify(meta));
      storage.setItem(idemKey, JSON.stringify(idem));
      writeError = null;
      return true;
    } catch (e) {
      writeError = e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22) ? 'quota' : 'unavailable';
      return false;
    }
  };

  const seedFresh = (recovered = false) => {
    state = opts.seed();
    idem = {};
    meta = { version: opts.version, seededAt: new Date().toISOString(), ...(recovered ? { recoveredAt: new Date().toISOString() } : {}) };
    writeAll();
  };

  const raw = storage?.getItem(stateKey);
  if (raw) {
    try {
      state = JSON.parse(raw) as S;
      meta = JSON.parse(storage?.getItem(metaKey) ?? 'null') ?? { version: opts.version, seededAt: new Date().toISOString() };
      idem = JSON.parse(storage?.getItem(idemKey) ?? '{}') ?? {};
    } catch {
      seedFresh(true);
    }
  } else {
    seedFresh();
  }

  const emit = () => listeners.forEach((l) => l());

  return {
    namespace,
    stateKey,
    getState: () => state,
    setState(update) {
      const before = state;
      state = typeof update === 'function' ? update(state) : { ...state, ...update };
      if (!writeAll() && opts.onWriteFailure === 'roll-back') state = before;
      emit();
    },
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    reset() {
      if (storage) {
        const doomed: string[] = [];
        for (let i = 0; i < storage.length; i++) {
          const k = storage.key(i);
          if (k && k.startsWith(namespace)) doomed.push(k);
        }
        doomed.forEach((k) => storage.removeItem(k));
      }
      seedFresh();
      emit();
    },
    meta: () => meta,
    seenIdempotencyKey: (key) => idem[key],
    rememberIdempotencyKey(key, resultId) {
      idem = { ...idem, [key]: resultId };
      writeAll();
    },
    lastWriteError: () => writeError,
  };
}

/**
 * React binding. Subscribes to the whole state snapshot (stable between
 * writes), then applies the selector, so derived selectors (filter/map) are safe.
 */
export function useStore<S extends object, T>(store: LocalStore<S>, select: (s: S) => T): T {
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  return select(state);
}

import type { LocalStore } from './store';
import { newId } from './ids';

export interface Entity {
  id: string;
  createdAt?: string;
  updatedAt?: string;
}

type CollectionKeys<S> = { [K in keyof S]: S[K] extends Entity[] ? K : never }[keyof S];
type ItemOf<S, K extends keyof S> = S[K] extends (infer T)[] ? T : never;

export interface Collection<T extends Entity> {
  list(): T[];
  get(id: string): T | undefined;
  /** Creates once per idempotency key; a repeat returns the first result. */
  create(input: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }, opts?: { idempotencyKey?: string }): T;
  update(id: string, patch: Partial<Omit<T, 'id'>>): T;
  remove(id: string): void;
}

export class NotFoundError extends Error {
  constructor(collection: string, id: string) {
    super(`No ${collection} record with id ${id}`);
  }
}

/** CRUD over one array-valued key of the store state. */
export function collection<S extends object, K extends CollectionKeys<S>>(
  store: LocalStore<S>,
  key: K,
  prefix = String(key).slice(0, 3),
): Collection<ItemOf<S, K> & Entity> {
  type T = ItemOf<S, K> & Entity;
  const read = () => (store.getState()[key] as unknown as T[]) ?? [];
  const write = (items: T[]) => store.setState((s) => ({ ...s, [key]: items }));

  return {
    list: read,
    get: (id) => read().find((x) => x.id === id),
    create(input, opts) {
      if (opts?.idempotencyKey) {
        const prior = store.seenIdempotencyKey(`${String(key)}:${opts.idempotencyKey}`);
        const existing = prior ? read().find((x) => x.id === prior) : undefined;
        if (existing) return existing;
      }
      const now = new Date().toISOString();
      const item = { ...input, id: input.id ?? newId(prefix), createdAt: now, updatedAt: now } as unknown as T;
      write([...read(), item]);
      if (opts?.idempotencyKey) store.rememberIdempotencyKey(`${String(key)}:${opts.idempotencyKey}`, item.id);
      return item;
    },
    update(id, patch) {
      const items = read();
      const idx = items.findIndex((x) => x.id === id);
      if (idx < 0) throw new NotFoundError(String(key), id);
      const next = { ...items[idx], ...patch, id, updatedAt: new Date().toISOString() } as T;
      write([...items.slice(0, idx), next, ...items.slice(idx + 1)]);
      return next;
    },
    remove(id) {
      write(read().filter((x) => x.id !== id));
    },
  };
}

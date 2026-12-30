import { collection } from './collection';
import { createLocalStore, namespaceFor } from './store';

interface S {
  items: { id: string; title: string; createdAt?: string; updatedAt?: string }[];
}
const seed = (): S => ({ items: [{ id: 'a', title: 'Seed A' }] });

describe('createLocalStore', () => {
  it('persists under the app namespace and survives a reload', () => {
    const s1 = createLocalStore<S>({ app: 'business', version: 1, seed });
    s1.setState((s) => ({ items: [...s.items, { id: 'b', title: 'B' }] }));
    expect(s1.stateKey).toBe('sixth.px.business.v1.state');
    const s2 = createLocalStore<S>({ app: 'business', version: 1, seed });
    expect(s2.getState().items.map((i) => i.id)).toEqual(['a', 'b']);
  });

  it('reset clears only its own namespace', () => {
    const biz = createLocalStore<S>({ app: 'business', version: 1, seed });
    const per = createLocalStore<S>({ app: 'personal', version: 1, seed });
    localStorage.setItem('sixth.theme', 'dark');
    biz.setState({ items: [] });
    per.setState({ items: [] });
    biz.reset();
    expect(biz.getState().items).toHaveLength(1);
    expect(createLocalStore<S>({ app: 'personal', version: 1, seed }).getState().items).toHaveLength(0);
    expect(localStorage.getItem('sixth.theme')).toBe('dark');
    expect(Object.keys(localStorage).filter((k) => k.startsWith(namespaceFor('business')))).not.toHaveLength(0);
  });

  it('recovers from corrupt stored data by restoring the seed', () => {
    localStorage.setItem('sixth.px.personal.v1.state', '{not json');
    const s = createLocalStore<S>({ app: 'personal', version: 1, seed });
    expect(s.getState().items[0].title).toBe('Seed A');
    expect(s.meta().recoveredAt).toBeTruthy();
  });

  it('notifies subscribers on write', () => {
    const s = createLocalStore<S>({ app: 'business', version: 1, seed });
    const fn = vi.fn();
    const off = s.subscribe(fn);
    s.setState({ items: [] });
    off();
    s.setState({ items: [] });
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('collection', () => {
  it('creates, updates and removes records', () => {
    const store = createLocalStore<S>({ app: 'business', version: 1, seed });
    const items = collection(store, 'items', 'itm');
    const c = items.create({ title: 'New' });
    expect(c.id).toMatch(/^itm_/);
    expect(items.update(c.id, { title: 'Renamed' }).title).toBe('Renamed');
    items.remove(c.id);
    expect(items.get(c.id)).toBeUndefined();
    expect(() => items.update('missing', { title: 'x' })).toThrow(/No items record/);
  });

  it('creates once per idempotency key, also after a reload', () => {
    const store = createLocalStore<S>({ app: 'personal', version: 1, seed });
    const first = collection(store, 'items').create({ title: 'Once' }, { idempotencyKey: 'k1' });
    const again = collection(createLocalStore<S>({ app: 'personal', version: 1, seed }), 'items').create({ title: 'Once' }, { idempotencyKey: 'k1' });
    expect(again.id).toBe(first.id);
    expect(createLocalStore<S>({ app: 'personal', version: 1, seed }).getState().items).toHaveLength(2);
  });
});

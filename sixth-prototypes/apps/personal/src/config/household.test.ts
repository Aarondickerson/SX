import type { Proposal } from '@px/intelligence-adapter';
import { at } from '@px/prototype-data';
import { actorFor } from './capabilities';
import { personalIntelligence, when, type ReviewItem } from './intelligence';
import { hubFrom, seedDemo, seedFresh } from '../data/seed';
import { loadDemo, personalStore } from '../data/store';
import type { Member } from '../data/types';

const [maya, sam, leo] = seedDemo().members;
const ctx = { label: 'Today' };
const propose = async (text: string, who: Member = maya) => (await personalIntelligence.propose({ text, actor: actorFor(who), context: ctx })) as Proposal;
const apply = (p: Proposal, who: Member = maya) => personalIntelligence.commit(p, { confirmed: true, actor: actorFor(who) });
const st = () => personalStore.getState();

const solo: Member = { id: 'mem_me', name: 'Avery Quinn', role: 'owner', status: 'active' };
function freshSolo() {
  personalStore.reset();
  personalStore.setState({
    ...seedFresh(),
    account: { status: 'created', name: solo.name, email: 'avery@example.test', createdAt: new Date().toISOString() },
    onboarding: { status: 'done', step: 4, intents: ['household'], note: '' },
    actingId: solo.id,
    members: [solo],
    hubs: [hubFrom('hub_h', 'household', 0, solo.id, [solo.id], 'onboarding')],
  });
}

describe('household boundaries for Sixth writes', () => {
  beforeEach(() => loadDemo());

  it("Sam's journal entry lands in Sam's own Journal, proposed first and created only on apply (M1, M6)", async () => {
    const before = st().hubs.length;
    const p = await propose('Journal: long day, good dinner', sam);
    expect(p.inputs).toMatchObject({ newHub: { template: 'journal', context: 'personal' } });
    expect(p.preview?.join(' ')).toMatch(/New Hub: Journal · just you/);
    expect(st().hubs.length).toBe(before);
    expect((await apply(p, sam)).status).toBe('succeeded');
    const entry = st().records.find((r) => r.title === 'Long day, good dinner')!;
    const hub = st().hubs.find((h) => h.id === entry.hubId)!;
    expect(hub.ownerId).toBe(sam.id);
    expect(entry).toMatchObject({ ownerId: sam.id, private: true });
    expect(st().records.filter((r) => r.hubId === 'hub_journal' && r.ownerId === sam.id)).toHaveLength(0);
  });

  it("Sam's spending and races never go into Maya's personal Hubs", async () => {
    const spend = await propose('I paid $60 for gas', sam);
    expect(spend.inputs).toMatchObject({ title: 'Gas', category: 'Transport', newHub: { template: 'money' } });
    const races = await propose('Find 5K races within 10 miles', sam);
    expect(races.inputs.hubId).toBeUndefined();
    const mayaRaces = await propose('Find 5K races within 10 miles');
    expect(mayaRaces.inputs.hubId).toBe('hub_running');
  });

  it("a shared reminder from Sam goes to the household Hub he belongs to", async () => {
    const p = await propose('Remind me to call the plumber tomorrow at 6pm', sam);
    expect(p.inputs.hubId).toBe('hub_household');
    expect(new Date(String(p.inputs.date)).getHours()).toBe(18);
  });

  it('a goal with no fitting Hub proposes a named Goals Hub instead of creating "New Hub" silently', async () => {
    const before = st().hubs.length;
    const p = await propose('Read 12 books by June');
    expect(p.inputs).toMatchObject({ hub: 'Goals', newHub: { name: 'Goals' } });
    expect(st().hubs.length).toBe(before);
  });
});

describe('imports use the real household (M2)', () => {
  it('a fresh solo account gets only its own member and no demo names', async () => {
    freshSolo();
    const p = await propose('Read the school newsletter and add the dates', solo);
    const items = p.inputs.items as ReviewItem[];
    expect(items.every((x) => !x.assigneeId || x.assigneeId === solo.id)).toBe(true);
    expect(JSON.stringify(items)).not.toMatch(/Leo|mem_(maya|sam|leo)/);
    const trash = await propose('Import the trash pickup schedule', solo);
    expect((trash.inputs.items as ReviewItem[]).every((x) => x.assigneeId === solo.id)).toBe(true);
  });

  it('the demo household still gets its child and second adult', async () => {
    loadDemo();
    const items = (await propose('Read the school newsletter and add the dates')).inputs.items as ReviewItem[];
    expect(items.find((x) => x.key === 'trip')).toMatchObject({ title: 'Science Center field trip (Leo)', assigneeId: leo.id });
    expect(items.find((x) => x.key === 'lunch')?.assigneeId).toBe(sam.id);
  });
});

describe('repeat requests and phrasing', () => {
  beforeEach(() => loadDemo());

  it('a repeated renewal reminder says it already exists and writes and charges nothing (M7)', async () => {
    const first = await propose('Remind me 3 days before Gym renews');
    expect(first.inputs.alreadyExists).toBe(false);
    await apply(first);
    const count = st().records.length;
    const again = await propose('Remind me 3 days before Gym renews');
    expect(again.inputs.alreadyExists).toBe(true);
    expect(again.proposedResult).toMatch(/already have a reminder/);
    const ex = await apply(again);
    expect(ex.result).toMatchObject({ noop: true });
    expect(st().records.length).toBe(count);
  });

  it('a renewal reminder is never dated in the past', async () => {
    await apply(await propose('Remind me 7 days before Streamly renews'));
    const r = st().records.find((x) => x.title.startsWith('Streamly subscription renews in 7 days'))!;
    expect(new Date(r.date!).getTime()).toBeGreaterThan(Date.now());
  });

  it('honours stated times and days', () => {
    expect(new Date(when('tomorrow at 6pm')!).getHours()).toBe(18);
    expect(new Date(when('tomorrow at 6:30 pm')!).getMinutes()).toBe(30);
    expect(when('yesterday')).toBe(at(-1, 9));
    expect(new Date(when('next tuesday at 3pm')!).getDay()).toBe(2);
  });

  it('understands the common phrasings the validation tried', async () => {
    expect(await propose('Paid $9 for coffee')).toMatchObject({ capability: { id: 'personal.expense.create' }, inputs: { title: 'Coffee', amount: 9 } });
    const yest = await propose('Spent 23.50 on groceries yesterday');
    expect(yest.inputs).toMatchObject({ title: 'Groceries', amount: 23.5 });
    expect(new Date(String(yest.inputs.date)).getDate()).toBe(new Date(at(-1, 12)).getDate());
    expect(await propose('Dentist appointment next Tuesday at 3pm')).toMatchObject({ capability: { id: 'personal.event.create' } });
    const tenK = await propose('Find a 10K this spring');
    expect(tenK.capability.id).toBe('personal.events.find');
    expect((tenK.inputs.items as ReviewItem[]).length).toBeGreaterThan(0);
    expect(await propose('Add milk to the shopping list')).toMatchObject({ capability: { id: 'personal.collection.add' }, inputs: { item: 'Milk', list: 'Shopping list' } });
    expect(await propose('Remind me 3 days before Streamly renews')).toMatchObject({ capability: { id: 'personal.bill.remind' } });
  });

  it("a child adding to an adult's list is held for approval (M4)", async () => {
    const p = await propose('Add goggles to the packing list', leo);
    expect(p.inputs.listId).toBe('rec_4b');
    await apply(p, leo);
    const list = st().records.find((r) => r.id === 'rec_4b')!;
    expect(list.entries).toHaveLength(3);
    expect(list.pendingEdit?.changes.entries).toHaveLength(4);
  });
});

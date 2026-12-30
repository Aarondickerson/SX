import type { Proposal } from '@px/intelligence-adapter';
import { createTestAdapter } from '@px/intelligence-adapter';
import { actorFor, personalRegistry } from './capabilities';
import { personalIntelligence, personalScenarios, SCHOOL_SOURCE, WASTE_SOURCE, type ProposedHub, type ReviewItem } from './intelligence';
import { canSeeHub, loadDemo, personalStore, visibleTo } from '../data/store';
import { seedDemo } from '../data/seed';

const [maya, sam, leo] = seedDemo().members;
const ctx = { label: 'Today' };

/** Propose-only checks run without latency; commits go through the app's real adapter. */
const adapter = () => createTestAdapter({ registry: personalRegistry, scenarios: personalScenarios, handlers: {} });
const propose = async (text: string, who = maya) => (await personalIntelligence.propose({ text, actor: actorFor(who), context: ctx })) as Proposal;

describe('Personal scenarios', () => {
  beforeEach(() => loadDemo());

  it('routes each section 9 request to its capability', async () => {
    const a = adapter();
    const cases: [string, string][] = [
      ['Import the trash pickup schedule', 'personal.import.schedule'],
      ['Read the school newsletter and add the dates', 'personal.import.schedule'],
      ['Find 5K races within 25 miles', 'personal.events.find'],
      ['Run a 5K under 30 minutes by March', 'personal.goal.create'],
      ['Spent $14 on lunch', 'personal.expense.create'],
      ['Journal: slept badly, long day', 'personal.journal.create'],
      ['Remind me 3 days before Streamly renews', 'personal.bill.remind'],
      ['Follow horror films at local theaters', 'personal.follow.create'],
      ['Follow jazz concerts within 20 miles', 'personal.follow.create'],
      ['Create a hub for my book club', 'personal.hub.create'],
    ];
    for (const [text, id] of cases) {
      const r = await a.propose({ text, actor: actorFor(maya), context: ctx });
      expect(r, text).toMatchObject({ kind: 'proposal', capability: { id } });
    }
  });

  it('a reminder without a time asks for it; an ambiguous request offers choices', async () => {
    const a = adapter();
    expect(await a.propose({ text: 'Remind me to call mom', actor: actorFor(maya), context: ctx })).toMatchObject({ failure: 'invalid' });
    expect(await a.propose({ text: 'add the race', actor: actorFor(maya), context: ctx })).toMatchObject({ failure: 'ambiguous' });
  });

  it('the simulated child cannot import into the household; nobody can invite through Sixth', async () => {
    expect(await adapter().propose({ text: 'Import the trash pickup schedule', actor: actorFor(leo), context: ctx })).toMatchObject({ failure: 'unauthorized' });
    expect(await adapter().propose({ text: 'Invite Rosa to the household', actor: actorFor(maya), context: ctx })).toMatchObject({ failure: 'unauthorized' });
  });

  it('newsletter import adds only kept dates, with chosen assignees, shared with the household, once', async () => {
    const p = await propose('Read the school newsletter and add the dates');
    expect(p.permissions.needsConfirmation).toBe(true);
    const items = (p.inputs.items as ReviewItem[]).map((x) => (x.key === 'picture' ? { ...x, include: false } : x.key === 'lunch' ? { ...x, assigneeId: maya.id } : x));
    const edited = { ...p, inputs: { ...p.inputs, items } };
    expect((await personalIntelligence.commit(edited, { confirmed: true, actor: actorFor(maya) })).status).toBe('succeeded');
    await personalIntelligence.commit(edited, { confirmed: true, actor: actorFor(maya) });
    const added = personalStore.getState().records.filter((r) => r.source === 'import_simulated');
    expect(added).toHaveLength(5);
    expect(added.find((r) => r.title.startsWith('Pack lunch'))?.assigneeId).toBe(maya.id);
    expect(added.every((r) => r.sharedWith.includes(sam.id))).toBe(true);
  });

  it('applying needs confirmation, and dropping every date fails without writing', async () => {
    const p = await propose('Import the trash pickup schedule');
    expect((await personalIntelligence.commit(p, { confirmed: false, actor: actorFor(maya) })).status).toBe('needs_confirmation');
    const none = { ...p, inputs: { ...p.inputs, items: (p.inputs.items as ReviewItem[]).map((x) => ({ ...x, include: false })) } };
    const before = personalStore.getState().records.length;
    expect((await personalIntelligence.commit(none, { confirmed: true, actor: actorFor(maya) })).status).toBe('failed');
    expect(personalStore.getState().records.length).toBe(before);
  });

  it('a damaged scan fails on apply and a switched-off source is unavailable', async () => {
    const scan = await propose('Import dates from the scanned school newsletter');
    expect((await personalIntelligence.commit(scan, { confirmed: true, actor: actorFor(maya) })).failure).toMatchObject({ failure: 'processing_failure' });
    for (const [src, text] of [[WASTE_SOURCE, 'Import the trash pickup schedule'], [SCHOOL_SOURCE, 'Read the school newsletter and add the dates']]) {
      personalIntelligence.setSourceAvailable(src, false);
      const r = await personalIntelligence.propose({ text, actor: actorFor(maya), context: ctx });
      personalIntelligence.setSourceAvailable(src, true);
      expect(r).toMatchObject({ failure: 'source_unavailable' });
    }
  });

  it('Hub generation creates only the Hubs kept, with the edited names', async () => {
    const p = await propose('Set up hubs for running and money');
    const hubs = (p.inputs.hubs as ProposedHub[]).map((h) => (h.template === 'money' ? { ...h, include: false } : { ...h, name: 'Trail runs' }));
    const before = personalStore.getState().hubs.length;
    await personalIntelligence.commit({ ...p, inputs: { hubs } }, { confirmed: true, actor: actorFor(maya) });
    const after = personalStore.getState().hubs;
    expect(after).toHaveLength(before + 1);
    expect(after.at(-1)?.name).toBe('Trail runs');
  });

  it('during an outage nothing is proposed', async () => {
    personalIntelligence.setOutage(true);
    const r = await personalIntelligence.propose({ text: 'Spent $5 on coffee', actor: actorFor(maya), context: ctx });
    personalIntelligence.setOutage(false);
    expect(r.kind).toBe('failure');
  });
});

describe('household boundaries', () => {
  beforeEach(() => loadDemo());

  it('private records stay with their owner, even in a shared Hub', () => {
    const s = personalStore.getState();
    const privateNote = s.records.find((r) => r.private && r.hubId === 'hub_household')!;
    expect(visibleTo(privateNote.ownerId, privateNote, s.hubs)).toBe(true);
    for (const m of s.members.filter((x) => x.id !== privateNote.ownerId)) expect(visibleTo(m.id, privateNote, s.hubs)).toBe(false);
  });

  it('personal Hubs are invisible to others; household Hubs follow membership', () => {
    const s = personalStore.getState();
    const journal = s.hubs.find((h) => h.id === 'hub_journal')!;
    const household = s.hubs.find((h) => h.id === 'hub_household')!;
    expect(canSeeHub(sam.id, journal)).toBe(false);
    expect(canSeeHub(leo.id, household)).toBe(true);
    expect(canSeeHub(leo.id, { ...household, memberIds: household.memberIds.filter((x) => x !== leo.id) })).toBe(false);
  });
});

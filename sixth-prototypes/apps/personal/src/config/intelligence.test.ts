import type { Proposal } from '@px/intelligence-adapter';
import { createTestAdapter } from '@px/intelligence-adapter';
import { actorFor, personalRegistry } from './capabilities';
import { personalIntelligence, personalScenarios, WASTE_SOURCE } from './intelligence';
import { personalStore } from '../data/store';
import { seedPersonal } from '../data/seed';

const [maya, , leo] = seedPersonal().members;

/** Propose-only checks run without latency; commits below go through the app's real adapter. */
const adapter = () => createTestAdapter({ registry: personalRegistry, scenarios: personalScenarios, handlers: {} });

describe('Personal scenarios', () => {
  beforeEach(() => personalStore.reset());

  it('a reminder with a time becomes a proposal; without one it asks for the time', async () => {
    const a = adapter();
    const ctx = { label: 'Today' };
    expect(await a.propose({ text: 'Remind me to stretch tonight', actor: actorFor(maya), context: ctx })).toMatchObject({ kind: 'proposal', inputs: { title: 'stretch' } });
    expect(await a.propose({ text: 'Remind me to call mom', actor: actorFor(maya), context: ctx })).toMatchObject({ failure: 'invalid' });
  });

  it('the simulated child cannot import into the household', async () => {
    const r = await adapter().propose({ text: 'Import the trash pickup schedule', actor: actorFor(leo), context: { label: 'Today' } });
    expect(r).toMatchObject({ failure: 'unauthorized' });
  });

  it('follows are visibly deferred, not silently missing', async () => {
    const r = await adapter().propose({ text: 'Follow jazz concerts nearby', actor: actorFor(maya), context: { label: 'Today' } });
    expect(r).toMatchObject({ failure: 'unauthorized', title: 'Not in this prototype yet' });
  });

  it('importing the schedule writes shared reminders once, even if repeated', async () => {
    const run = async () => {
      const p = (await personalIntelligence.propose({ text: 'Import the trash pickup schedule', actor: actorFor(maya), context: { label: 'Today' } })) as Proposal;
      expect(p.kind).toBe('proposal');
      expect(p.permissions.needsConfirmation).toBe(true);
      return personalIntelligence.commit(p, { confirmed: true, actor: actorFor(maya) });
    };
    const before = personalStore.getState().records.length;
    expect((await run()).status).toBe('succeeded');
    await run();
    const imported = personalStore.getState().records.filter((r) => r.source === 'import_simulated');
    expect(personalStore.getState().records.length).toBe(before + 4);
    expect(imported.every((r) => r.sharedWith.includes('mem_sam'))).toBe(true);
  });

  it('the waste schedule can be switched off to show source-unavailable', async () => {
    personalIntelligence.setSourceAvailable(WASTE_SOURCE, false);
    const r = await personalIntelligence.propose({ text: 'Import the trash pickup schedule', actor: actorFor(maya), context: { label: 'Today' } });
    personalIntelligence.setSourceAvailable(WASTE_SOURCE, true);
    expect(r).toMatchObject({ failure: 'source_unavailable' });
  });
});

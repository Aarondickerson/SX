import { createRegistry, type Actor, type CapabilityContract } from '@px/shared-capabilities';
import { createTestAdapter } from './adapter';
import type { Proposal, Scenario } from './types';

const cap = (over: Partial<CapabilityContract>): CapabilityContract => ({
  id: 'c',
  version: 1,
  product: 'personal',
  label: 'Thing',
  summary: '',
  context: 'personal',
  risk: 'reversible',
  surfaces: ['direct', 'intelligence'],
  inputs: [],
  requires: [],
  idempotent: true,
  ...over,
});

const registry = createRegistry([
  cap({ id: 'remind', label: 'Set a reminder', inputs: [{ key: 'when', label: 'When', type: 'datetime', required: true }], intelligenceCost: { units: 1, display: '$0.01' } }),
  cap({ id: 'task', label: 'Add a task' }),
  cap({ id: 'import', label: 'Import a schedule', risk: 'consequential', context: 'household', requires: ['household.write'], intelligenceCost: { units: 6, display: '$0.06' } }),
  cap({ id: 'broken', label: 'Broken' }),
]);

const scenarios: Scenario[] = [
  { id: 'remind', capabilityId: 'remind', match: [['remind']], intent: 'Remind', extract: (t) => ({ when: t.includes('tomorrow') ? '2027-01-01T09:00:00Z' : undefined }), describe: () => ({ result: 'Adds a reminder.' }), manualHref: '/today' },
  { id: 'task', capabilityId: 'task', match: [['add']], intent: 'Task', describe: () => ({ result: 'Adds a task.' }) },
  { id: 'race', capabilityId: 'remind', match: [['race']], intent: 'Race', extract: () => ({ when: '2027-01-01T09:00:00Z' }), describe: () => ({ result: 'Race day.' }) },
  { id: 'import', capabilityId: 'import', match: [['trash'], ['schedule']], intent: 'Import', dependsOn: 'City', describe: () => ({ result: 'Imports.' }) },
  { id: 'broken', capabilityId: 'broken', match: [['explode']], intent: 'Broken', failOnCommit: true, describe: () => ({ result: 'Will fail.' }) },
];

const adult: Actor = { id: 'm', name: 'Maya', product: 'personal', role: 'owner', roleLabel: 'owner', permissions: ['household.write'], contexts: ['personal', 'household'] };
const child: Actor = { ...adult, id: 'l', name: 'Leo', role: 'child', roleLabel: 'child', permissions: [], contexts: ['personal'] };

function setup() {
  const ran: string[] = [];
  const adapter = createTestAdapter({
    registry,
    scenarios,
    handlers: { remind: () => (ran.push('remind'), { message: 'Reminder set.' }), task: () => ({ message: 'ok' }), import: () => (ran.push('import'), { message: 'Imported.' }), broken: () => ({ message: 'never' }) },
  });
  const ask = (text: string, actor = adult, capabilityId?: string) => adapter.propose({ text, actor, context: { label: 'Today' } }, { capabilityId });
  return { adapter, ask, ran };
}

describe('intelligence adapter', () => {
  it('proposes without changing anything, then commits and meters cost', async () => {
    const { adapter, ask, ran } = setup();
    const p = await ask('remind me tomorrow');
    expect(p.kind).toBe('proposal');
    expect(ran).toEqual([]);
    const ex = await adapter.commit(p as Proposal, { confirmed: true, actor: adult });
    expect(ex.status).toBe('succeeded');
    expect(ran).toEqual(['remind']);
    expect(adapter.usage()).toMatchObject([{ capabilityId: 'remind', units: 1, display: '$0.01' }]);
  });

  it('is deterministic for the same input', async () => {
    const { ask } = setup();
    const a = (await ask('remind me tomorrow')) as Proposal;
    const b = (await ask('remind me tomorrow')) as Proposal;
    expect(a.inputs).toEqual(b.inputs);
    expect(a.proposedResult).toBe(b.proposedResult);
  });

  it('ambiguous: offers a choice and resolves to the chosen capability', async () => {
    const { ask } = setup();
    const r = await ask('add the race');
    expect(r).toMatchObject({ kind: 'failure', failure: 'ambiguous' });
    const choices = r.kind === 'failure' ? r.recovery.map((x) => x.capabilityId) : [];
    expect(choices.sort()).toEqual(['remind', 'task']);
    expect(await ask('add the race', adult, 'task')).toMatchObject({ kind: 'proposal', capability: { id: 'task' } });
    expect(await ask('something unrelated')).toMatchObject({ failure: 'ambiguous' });
  });

  it('invalid: names the missing input and offers a manual path', async () => {
    const { ask } = setup();
    const r = await ask('remind me to call');
    expect(r).toMatchObject({ failure: 'invalid', errors: ['When is required.'] });
    expect(r.kind === 'failure' && r.recovery.find((x) => x.id === 'do_manually')?.href).toBe('/today');
  });

  it('unauthorized: the child account cannot import into the household', async () => {
    const { ask } = setup();
    expect(await ask('import the trash schedule', child)).toMatchObject({ failure: 'unauthorized' });
  });

  it('source_unavailable: a switched-off source blocks only what depends on it', async () => {
    const { adapter, ask } = setup();
    adapter.setSourceAvailable('City', false);
    expect(await ask('import the trash schedule')).toMatchObject({ failure: 'source_unavailable' });
    expect(await ask('remind me tomorrow')).toMatchObject({ kind: 'proposal' });
  });

  it('processing_failure: nothing is charged and retry is offered', async () => {
    const { adapter, ask } = setup();
    const p = (await ask('explode')) as Proposal;
    const ex = await adapter.commit(p, { confirmed: true, actor: adult });
    expect(ex).toMatchObject({ status: 'failed', charged: null, failure: { failure: 'processing_failure' } });
    expect(ex.failure?.recovery.map((r) => r.id)).toContain('retry');
    expect(adapter.usage()).toEqual([]);
  });

  it('consequential actions wait for confirmation', async () => {
    const { adapter, ask, ran } = setup();
    const p = (await ask('import the trash schedule')) as Proposal;
    expect(p.permissions.needsConfirmation).toBe(true);
    expect((await adapter.commit(p, { confirmed: false, actor: adult })).status).toBe('needs_confirmation');
    expect(ran).toEqual([]);
    expect((await adapter.commit(p, { confirmed: true, actor: adult })).status).toBe('succeeded');
  });

  it('outage: every request fails safely with a manual path', async () => {
    const { adapter, ask } = setup();
    adapter.setOutage(true);
    const r = await ask('remind me tomorrow');
    expect(r).toMatchObject({ failure: 'source_unavailable' });
    expect(r.kind === 'failure' && r.recovery.map((x) => x.id)).toEqual(['do_manually', 'retry']);
  });
});

import type { Proposal } from '@px/intelligence-adapter';
import { DOMAINS } from './nav';
import { ROLES, actorFor, canSee, roleByKey } from './roles';
import { businessIntelligence, PMS_SOURCE } from './intelligence';
import { businessStore } from '../data/store';

describe('Business configuration', () => {
  beforeEach(() => businessStore.reset());

  it('has the six navigation domains in order', () => {
    expect(DOMAINS.map((d) => d.label)).toEqual(['Work', 'Operations', 'Growth & marketing', 'Analytics', 'Services', 'Admin']);
  });

  it('role gating hides Admin from front office and shows it to workspace admins', () => {
    expect(canSee(roleByKey('front_office'), 'roles')).toBe(false);
    expect(canSee(roleByKey('workspace_admin'), 'roles')).toBe(true);
    expect(ROLES.every((r) => canSee(r, 'today'))).toBe(true);
  });

  it('a follow-up from Sixth lands in tasks only after confirmation', async () => {
    const actor = actorFor(roleByKey('office_manager'));
    const before = businessStore.getState().tasks.length;
    const p = (await businessIntelligence.propose({ text: 'Follow up with Dana tomorrow', actor, context: { label: 'Today' } })) as Proposal;
    expect(p.kind).toBe('proposal');
    expect(businessStore.getState().tasks.length).toBe(before);
    expect((await businessIntelligence.commit(p, { confirmed: true, actor })).status).toBe('succeeded');
    expect(businessStore.getState().tasks.at(-1)?.title).toBe('Follow up with Dana Lowe');
  });

  it('appointment requests need the simulated practice system', async () => {
    const actor = actorFor(roleByKey('office_manager'));
    businessIntelligence.setSourceAvailable(PMS_SOURCE, false);
    const r = await businessIntelligence.propose({ text: 'Schedule an appointment for Alex tomorrow', actor, context: { label: 'Today' } });
    businessIntelligence.setSourceAvailable(PMS_SOURCE, true);
    expect(r).toMatchObject({ failure: 'source_unavailable' });
  });
});

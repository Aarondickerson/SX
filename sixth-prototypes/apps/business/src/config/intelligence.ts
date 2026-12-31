import { createIntelligenceAdapter, type IntelligenceAdapter, type IntelligenceRequest, type Scenario } from '@px/intelligence-adapter';
import { at } from '@px/prototype-data';
import { businessRegistry } from './capabilities';
import { businessStore, customers, effectiveConfig, inquiries } from '../data/store';
import { createTask, dueFrom, requestVisit } from '../domain/actions';

export const PMS_SOURCE = 'Practice system (PMS)';

/** The person a request is about: named in the text, or the record the user has open. */
function personFor(text: string, req?: IntelligenceRequest) {
  const t = text.toLowerCase();
  const named = customers.list().find((c) => t.includes(c.name.toLowerCase()) || t.includes(c.name.split(' ')[0].toLowerCase()));
  if (named) return named;
  const id = req?.context.recordId;
  if (!id) return undefined;
  if (id.startsWith('cus_')) return customers.get(id);
  const inq = inquiries.get(id);
  return inq?.customerId ? customers.get(inq.customerId) : undefined;
}

function whenFrom(text: string, hour: number): string | undefined {
  const t = text.toLowerCase();
  if (t.includes('tomorrow')) return at(1, hour);
  if (t.includes('today')) return at(0, 16);
  if (t.includes('next week')) return at(7, hour);
  if (/\bmonday\b/.test(t)) {
    const d = new Date();
    return at(((8 - d.getDay()) % 7) || 7, hour);
  }
  if (t.includes('as usual') || t.includes('default')) return dueFrom(effectiveConfig(businessStore.getState()).preferences.defaultDue);
  return undefined;
}

const fmt = (iso: unknown) =>
  typeof iso === 'string' ? new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : '';

/**
 * Deterministic Business scenarios. Failure demos:
 * - "Follow up with Dana" (no day) → invalid, asks for the due time
 * - "Schedule a follow-up" → ambiguous: follow-up or appointment request
 * - "Summarize the week" as front office → unauthorized (needs reports access)
 * - "Publish the campaign" → deferred
 * - PMS switched off on Prototype data → source unavailable for requests
 * - "Summarize the week and email it" → processing failure (sending isn't available)
 */
export const businessScenarios: Scenario[] = [
  {
    id: 'task-follow-up',
    capabilityId: 'business.task.create',
    match: [['follow up', 'follow-up', 'followup', 'remind', 'call back', 'callback']],
    intent: 'Create a follow-up so it shows in Today',
    extract: (text, req) => {
      const c = personFor(text, req);
      return { title: c ? `Follow up with ${c.name}` : 'Follow up', customer: c?.name, due: whenFrom(text, 9) };
    },
    describe: (i, req) => ({
      result: `Adds "${i.title}" due ${fmt(i.due)}, owned by ${req.actor.name}. It will appear in Today${i.customer ? ` and on ${i.customer}'s record` : ''}.`,
    }),
    sources: (req) => [{ label: req.context.recordId ? `Open record: ${req.context.label}` : 'People records', kind: 'record' }],
    manualHref: '/tasks?new=1',
  },
  {
    id: 'appointment-request',
    capabilityId: 'business.appointment.request',
    match: [['book', 'schedule', 'appointment']],
    intent: 'Ask the practice system for an appointment slot',
    dependsOn: PMS_SOURCE,
    extract: (text, req) => {
      const c = personFor(text, req);
      return { customer: c?.name, start: whenFrom(text, 10) };
    },
    describe: (i) => ({
      result: `Sends a request for ${i.customer} at ${fmt(i.start)}. It stays "Requested" until the practice system confirms.`,
      preview: ['No message is sent to the patient.', 'The practice system is simulated in this prototype.'],
    }),
    sources: () => [{ label: PMS_SOURCE, kind: 'simulated', freshness: 'synced 4 min ago (simulated)' }],
    manualHref: '/schedule',
  },
  {
    id: 'report-summary',
    capabilityId: 'business.report.summarize',
    match: [['summarize', 'summary', 'how did we do'], ['week', 'report']],
    intent: 'Draft a weekly summary from basic reports',
    describe: () => {
      const s = businessStore.getState();
      const open = s.tasks.filter((t) => !t.done).length;
      return { result: `Drafts a summary: ${s.inquiries.length} inquiries, ${open} open follow-ups, ${s.appointments.filter((a) => a.kind === 'visit').length} visits on the books.` };
    },
    sources: () => [{ label: 'Basic reports (deterministic metrics)', kind: 'record' }],
    manualHref: '/reports',
  },
  {
    id: 'report-summary-email',
    capabilityId: 'business.report.summarize',
    match: [['summarize', 'summary'], ['week', 'report'], ['email', 'send']],
    intent: 'Draft a weekly summary and send it',
    describe: () => ({ result: 'Drafts a weekly summary and emails it. Sending email is not available in this prototype, so this will fail and nothing will be sent.' }),
    failOnCommit: true,
    manualHref: '/reports',
  },
  {
    id: 'campaign-publish',
    capabilityId: 'business.campaign.publish',
    match: [['campaign']],
    intent: 'Publish a marketing campaign',
    describe: () => ({ result: 'Publishes the campaign.' }),
    manualHref: '/growth/campaigns',
  },
];

export const businessIntelligence = createIntelligenceAdapter({
  registry: businessRegistry,
  scenarios: businessScenarios,
  handlers: {
    'business.task.create': (i, actor) => {
      const c = customers.list().find((x) => x.name === i.customer);
      const t = createTask({ title: String(i.title), kind: 'follow_up', customerId: c?.id, due: String(i.due), owner: actor.name }, `Sixth for ${actor.name}`);
      return { message: `Follow-up added: ${t.title}, due ${fmt(t.due)}.`, result: t };
    },
    'business.appointment.request': (i, actor) => {
      const c = customers.list().find((x) => x.name === i.customer);
      if (!c) throw new Error(`No person named ${String(i.customer)}`);
      const a = requestVisit(c.id, 'Requested visit', String(i.start), 45, `Sixth for ${actor.name}`);
      return { message: `Request sent for ${c.name}. Status: Requested, not booked (simulated practice system).`, result: a };
    },
    'business.report.summarize': () => ({ message: 'Summary drafted. Review it in Basic reports before sharing.' }),
  },
});

/**
 * The adapter as this workspace configures it: capabilities switched off in
 * Configuration are refused before anything is proposed.
 */
export function configuredIntelligence(): IntelligenceAdapter {
  return {
    ...businessIntelligence,
    async propose(req, opts) {
      const r = await businessIntelligence.propose(req, opts);
      if (r.kind !== 'proposal') return r;
      const cfg = effectiveConfig(businessStore.getState());
      if (cfg.sixth.capabilities[r.capability.id] === false)
        return {
          kind: 'failure',
          failure: 'unauthorized',
          title: 'Turned off for this workspace',
          message: `An admin turned off "${r.capability.label}" for Sixth in Configuration. You can still do it yourself.`,
          capability: r.capability,
          recovery: [{ id: 'do_manually', label: 'Do it yourself instead', href: businessScenarios.find((s) => s.capabilityId === r.capability.id)?.manualHref }],
        };
      return r;
    },
  };
}

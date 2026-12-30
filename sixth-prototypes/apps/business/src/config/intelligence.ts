import { createIntelligenceAdapter, type Scenario } from '@px/intelligence-adapter';
import { at } from '@px/prototype-data';
import { businessRegistry } from './capabilities';
import { activity, appointments, businessStore, customers, tasks } from '../data/store';

export const PMS_SOURCE = 'Practice system (PMS)';

function findCustomer(text: string) {
  const t = text.toLowerCase();
  return customers.list().find((c) => t.includes(c.name.toLowerCase()) || t.includes(c.name.split(' ')[0].toLowerCase()));
}

function whenFrom(text: string, hour: number): string | undefined {
  const t = text.toLowerCase();
  if (t.includes('tomorrow')) return at(1, hour);
  if (t.includes('today')) return at(0, 16);
  if (t.includes('next week')) return at(7, hour);
  return undefined;
}

const fmt = (iso: unknown) =>
  typeof iso === 'string' ? new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : '';

/**
 * Deterministic Business scenarios. Failure demos:
 * "follow up with Dana" (no day) → invalid; "schedule a follow-up" → ambiguous;
 * "publish the campaign" → unauthorized/deferred; PMS switched off → source unavailable;
 * "summarize the week and email it" → processing failure.
 */
export const businessScenarios: Scenario[] = [
  {
    id: 'task-follow-up',
    capabilityId: 'business.task.create',
    match: [['follow up', 'follow-up', 'remind', 'call back', 'callback']],
    intent: 'Create a follow-up so it shows in Today',
    extract: (text) => {
      const c = findCustomer(text);
      return { title: c ? `Follow up with ${c.name}` : 'Follow up', customer: c?.name, due: whenFrom(text, 9) };
    },
    describe: (i) => ({
      result: `Adds "${i.title}" due ${fmt(i.due)}, owned by you. It will appear in Today.`,
    }),
    sources: () => [{ label: 'Customers', kind: 'record' }],
    manualHref: '/tasks',
  },
  {
    id: 'appointment-request',
    capabilityId: 'business.appointment.request',
    match: [['book', 'schedule', 'appointment']],
    intent: 'Ask the practice system for an appointment slot',
    dependsOn: PMS_SOURCE,
    extract: (text) => {
      const c = findCustomer(text);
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
      return { result: `Drafts a summary: ${s.inquiries.length} inquiries, ${open} open follow-ups, ${s.appointments.length} appointments on the books.` };
    },
    sources: () => [{ label: 'Basic reports (deterministic metrics)', kind: 'record' }],
    manualHref: '/reports',
  },
  {
    id: 'report-summary-email',
    capabilityId: 'business.report.summarize',
    match: [['summarize', 'summary'], ['week', 'report'], ['email', 'send']],
    intent: 'Draft a weekly summary and send it',
    describe: () => ({ result: 'Drafts a weekly summary. Sending email is not available, so this will fail and nothing will be sent.' }),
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
      const t = tasks.create({ title: String(i.title), kind: 'follow_up', customerId: c?.id, due: String(i.due), done: false, owner: actor.name.split(' ')[0] });
      activity.create({ at: new Date().toISOString(), actor: 'Sixth (for ' + actor.name + ')', customerId: c?.id, text: `Created follow-up "${t.title}".` });
      return { message: `Follow-up added: ${t.title}.`, result: t };
    },
    'business.appointment.request': (i) => {
      const c = customers.list().find((x) => x.name === i.customer);
      if (!c) throw new Error(`No customer named ${String(i.customer)}`);
      const start = String(i.start);
      const end = new Date(new Date(start).getTime() + 45 * 60000).toISOString();
      const a = appointments.create({ customerId: c.id, title: 'Requested visit', start, end, status: 'requested', source: 'sixth' });
      return { message: `Request sent for ${c.name}. Status: Requested (simulated practice system).`, result: a };
    },
    'business.report.summarize': () => ({ message: 'Summary drafted. Review it in Basic reports before sharing.' }),
  },
});

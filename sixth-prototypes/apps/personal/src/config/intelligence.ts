import { createIntelligenceAdapter, type Scenario } from '@px/intelligence-adapter';
import { at } from '@px/prototype-data';
import { personalRegistry } from './capabilities';
import { personalStore, records } from '../data/store';

export const WASTE_SOURCE = 'City waste schedule';

function when(text: string): string | undefined {
  const t = text.toLowerCase();
  if (t.includes('tonight')) return at(0, 19);
  if (t.includes('tomorrow')) return at(1, 9);
  if (t.includes('today')) return at(0, 17);
  if (t.includes('next week')) return at(7, 9);
  return undefined;
}

function strip(text: string): string {
  return text
    .replace(/^(please\s+)?(remind me to|remind me|add a task to|add|set a reminder to)\s+/i, '')
    .replace(/\s+(tonight|tomorrow|today|next week)\b.*$/i, '')
    .trim();
}

const fmt = (iso: unknown) =>
  typeof iso === 'string' ? new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : 'no date';

/**
 * Deterministic Personal scenarios. Failure demos: "remind me to call mom"
 * (no time) → invalid; "add the race" → ambiguous; "follow jazz" → deferred;
 * waste source off → unavailable; child actor importing → unauthorized.
 */
export const personalScenarios: Scenario[] = [
  {
    id: 'reminder',
    capabilityId: 'personal.reminder.create',
    match: [['remind']],
    intent: 'Set a reminder that shows in Today',
    extract: (text) => ({ title: strip(text) || 'Reminder', date: when(text) }),
    describe: (i) => ({ result: `Adds the reminder "${i.title}" for ${fmt(i.date)}.` }),
    manualHref: '/today',
  },
  {
    id: 'task',
    capabilityId: 'personal.task.create',
    match: [['add', 'task', 'todo', 'to-do']],
    intent: 'Add a task to the right Hub',
    extract: (text) => {
      const t = text.toLowerCase();
      const hub = t.includes('run') || t.includes('race') ? 'Running' : t.includes('pay') || t.includes('bill') ? 'Money' : 'Household';
      return { title: strip(text) || 'New task', hub, date: when(text) };
    },
    describe: (i) => ({ result: `Adds "${i.title}" to ${i.hub}${i.date ? `, due ${fmt(i.date)}` : ''}.` }),
    manualHref: '/hubs/hub_household',
  },
  {
    id: 'race-event',
    capabilityId: 'personal.reminder.create',
    match: [['race', '5k']],
    intent: 'Put a race on the running calendar',
    extract: (text) => ({ title: 'Race day', date: when(text) }),
    describe: (i) => ({ result: `Adds "Race day" on ${fmt(i.date)}.` }),
    manualHref: '/hubs/hub_running',
  },
  {
    id: 'trash-import',
    capabilityId: 'personal.import.schedule',
    match: [['trash', 'garbage', 'recycling', 'waste'], ['schedule', 'import', 'calendar', 'pickup', 'pick-up']],
    intent: 'Import the trash and recycling schedule as reminders',
    dependsOn: WASTE_SOURCE,
    extract: () => ({ source: `${WASTE_SOURCE} (simulated file)` }),
    describe: () => ({
      result: 'Adds 4 reminders for the next two weeks to the Household Hub, shared with Sam.',
      preview: ['Trash: Tuesday evenings', 'Recycling: every other Thursday', 'Nothing is sent to anyone.'],
    }),
    sources: () => [{ label: WASTE_SOURCE, kind: 'simulated', freshness: '2027 calendar (synthetic)' }],
    manualHref: '/hubs/hub_household',
  },
  {
    id: 'follow',
    capabilityId: 'personal.follow.create',
    match: [['follow']],
    intent: 'Follow a topic',
    extract: (text) => ({ topic: text.replace(/^follow\s+/i, '') }),
    describe: (i) => ({ result: `Follows "${i.topic}".` }),
    manualHref: '/library',
  },
];

function hubId(name: unknown): string {
  return personalStore.getState().hubs.find((h) => h.name === name)?.id ?? 'hub_household';
}

export const personalIntelligence = createIntelligenceAdapter({
  registry: personalRegistry,
  scenarios: personalScenarios,
  handlers: {
    'personal.reminder.create': (i, actor) => {
      const r = records.create({ hubId: 'hub_household', type: 'reminder', title: String(i.title), date: String(i.date), ownerId: actor.id, sharedWith: [], source: 'sixth' });
      return { message: `Reminder set: ${r.title}.`, result: r };
    },
    'personal.task.create': (i, actor) => {
      const r = records.create({ hubId: hubId(i.hub), type: 'task', title: String(i.title), date: i.date ? String(i.date) : undefined, done: false, stage: 'todo', ownerId: actor.id, sharedWith: [], source: 'sixth' });
      return { message: `Added to ${String(i.hub)}: ${r.title}.`, result: r };
    },
    'personal.import.schedule': (_i, actor) => {
      const dates = [at(1, 19), at(3, 19), at(8, 19), at(10, 19)];
      const titles = ['Trash out tonight', 'Recycling out tonight', 'Trash out tonight', 'Recycling out tonight'];
      dates.forEach((d, n) =>
        records.create(
          { hubId: 'hub_household', type: 'reminder', title: titles[n], date: d, ownerId: actor.id, sharedWith: ['mem_sam'], source: 'import_simulated' },
          { idempotencyKey: `waste-${n}` },
        ),
      );
      return { message: 'Imported 4 reminders into Household (simulated source).' };
    },
  },
});

import { createIntelligenceAdapter, type Scenario } from '@px/intelligence-adapter';
import { at } from '@px/prototype-data';
import { personalRegistry } from './capabilities';
import { NEWSLETTER, RACES_SOURCE, SCHOOL_SOURCE, WASTE_FILE, WASTE_SOURCE, newsletterItems, races, wasteDates, FILMS_SOURCE, MUSIC_SOURCE } from './fixtures';
import { TEMPLATES, templatesFromText } from './library';
import { hubFrom } from '../data/seed';
import { follows, hubs, personalStore, records } from '../data/store';
import type { CapabilityKey, Hub, HubTemplate } from '../data/types';

export { WASTE_SOURCE, SCHOOL_SOURCE, RACES_SOURCE };

export interface ProposedHub {
  key: string;
  template: HubTemplate;
  name: string;
  capabilities: CapabilityKey[];
  context: Hub['context'];
  include: boolean;
  why: string;
}

export interface ReviewItem {
  key: string;
  title: string;
  date: string;
  type: 'event' | 'task' | 'reminder' | 'milestone';
  assigneeId?: string;
  include: boolean;
  quote?: string;
  meta?: string;
  recurrence?: 'none' | 'weekly' | 'biweekly';
}

export function proposeHubs(templates: HubTemplate[]): ProposedHub[] {
  const uniq = Array.from(new Set(templates.length ? templates : (['household'] as HubTemplate[])));
  return uniq.map((t) => ({ key: t, template: t, name: TEMPLATES[t].name, capabilities: [...TEMPLATES[t].capabilities], context: TEMPLATES[t].context, include: true, why: TEMPLATES[t].why }));
}

function when(text: string): string | undefined {
  const t = text.toLowerCase();
  if (t.includes('tonight')) return at(0, 19);
  if (t.includes('tomorrow')) return at(1, 9);
  if (t.includes('today')) return at(0, 17);
  if (t.includes('next week')) return at(7, 9);
  const m = /in (\d+) days?/.exec(t);
  if (m) return at(Number(m[1]), 9);
  return undefined;
}

function deadline(text: string): string | undefined {
  const t = text.toLowerCase();
  const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const idx = months.findIndex((m) => t.includes(m));
  if (idx >= 0) {
    const now = new Date();
    const d = new Date(now.getFullYear() + (idx < now.getMonth() || (idx === now.getMonth() && now.getDate() > 1) ? 1 : 0), idx, 1, 9);
    return d.toISOString();
  }
  return when(text);
}

function strip(text: string): string {
  return text
    .replace(/^(please\s+)?(remind me to|remind me|add a task to|add|set a reminder to)\s+/i, '')
    .replace(/\s+(tonight|tomorrow|today|next week|in \d+ days?)\b.*$/i, '')
    .trim();
}

const fmt = (iso: unknown) => (typeof iso === 'string' ? new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : 'no date');

const radiusFrom = (t: string) => Number(/within (\d+)/i.exec(t)?.[1] ?? (/(nearby|near me)/i.test(t) ? 25 : 25));

/**
 * Deterministic Personal scenarios (section 9 workflows plus core capture).
 * Failure demos: "remind me to call mom" (no time) → invalid; "add the race" →
 * ambiguous; "invite Rosa" → can't be started from Sixth; child importing →
 * unauthorized; a source switched off → unavailable; "the scanned newsletter"
 * → processing failure on apply.
 */
export const personalScenarios: Scenario[] = [
  {
    id: 'hub-generate',
    capabilityId: 'personal.hub.create',
    match: [['hub'], ['create', 'make', 'set up', 'build', 'generate', 'new', 'start']],
    intent: 'Compose Hubs from the capability library',
    extract: (text) => {
      const t = templatesFromText(text);
      if (t.length) return { hubs: proposeHubs(t) };
      const name = /for (.+)$/i.exec(text)?.[1]?.replace(/[.?!]$/, '') ?? 'New Hub';
      return { hubs: [{ ...proposeHubs(['custom'])[0], name: name[0].toUpperCase() + name.slice(1) }] };
    },
    describe: (i) => ({ result: `Creates ${(i.hubs as ProposedHub[]).length} Hub${(i.hubs as ProposedHub[]).length === 1 ? '' : 's'}. Review each one, change what it includes, or remove it before applying.` }),
    sources: () => [{ label: 'Capability library', kind: 'policy' }],
    manualHref: '/library',
  },
  {
    id: 'trash-import',
    capabilityId: 'personal.import.schedule',
    match: [['trash', 'garbage', 'recycling', 'waste'], ['schedule', 'import', 'calendar', 'pickup', 'pick-up']],
    intent: 'Turn the waste calendar into household reminders',
    dependsOn: WASTE_SOURCE,
    extract: () => ({
      source: WASTE_FILE.label,
      items: wasteDates(4).map((d, n) => ({ key: `waste-${n}`, title: d.title, date: d.date, type: 'reminder', include: true, recurrence: d.recurrence, assigneeId: n % 2 === 0 ? 'mem_sam' : 'mem_maya', quote: WASTE_FILE.summary })),
    }),
    describe: () => ({ result: 'Adds the reminders you keep to the Household Hub, shared with the household. Nothing is sent to anyone.', preview: [WASTE_FILE.summary] }),
    sources: () => [{ label: WASTE_FILE.label, kind: 'simulated', freshness: '2027 calendar (synthetic)' }],
    manualHref: '/import',
  },
  {
    id: 'newsletter-scan',
    capabilityId: 'personal.import.schedule',
    match: [['newsletter', 'school'], ['import', 'read', 'add', 'dates', 'extract'], ['scan', 'damaged', 'photo']],
    intent: 'Read dates from a scanned newsletter',
    dependsOn: SCHOOL_SOURCE,
    extract: () => ({ source: 'Scanned newsletter photo (synthetic, low quality)', items: newsletterItems().slice(0, 2).map((x) => ({ ...x })) }),
    describe: () => ({ result: 'Tries to read the scan. The image is too blurry to read reliably, so applying will fail and nothing will be added.' }),
    sources: () => [{ label: 'Scanned newsletter photo (synthetic)', kind: 'simulated' }],
    failOnCommit: true,
    manualHref: '/import',
  },
  {
    id: 'newsletter',
    capabilityId: 'personal.import.schedule',
    match: [['newsletter', 'school'], ['import', 'read', 'add', 'dates', 'extract']],
    intent: 'Put school dates on the shared household calendar',
    dependsOn: SCHOOL_SOURCE,
    extract: () => ({ source: NEWSLETTER.subject, items: newsletterItems() }),
    describe: () => ({ result: 'Adds the dates you keep to the shared household calendar and assigns each task to the person you choose. Nothing is sent to the school.' }),
    sources: () => [{ label: `${SCHOOL_SOURCE} (email, synthetic)`, kind: 'simulated', freshness: `From ${NEWSLETTER.from}` }],
    manualHref: '/import',
  },
  {
    id: 'races',
    capabilityId: 'personal.events.find',
    match: [['5k', 'race', 'races'], ['find', 'search', 'near', 'within', 'look']],
    intent: 'Find 5K races within a radius',
    dependsOn: RACES_SOURCE,
    extract: (text) => {
      const radius = radiusFrom(text);
      return { radius, items: races().filter((r) => r.miles <= radius).map((r) => ({ key: r.id, title: r.name, date: r.date, type: 'event', include: false, meta: `${r.town} · ${r.miles} mi · entry ${r.fee}` })) };
    },
    describe: (i) => ({ result: `Found ${(i.items as ReviewItem[]).length} 5K races within ${i.radius} miles. Pick the ones to add to your Running calendar.` }),
    sources: () => [{ label: `${RACES_SOURCE} (synthetic)`, kind: 'simulated', freshness: 'Updated today (simulated)' }],
    manualHref: '/hubs/t/running',
  },
  {
    id: 'goal',
    capabilityId: 'personal.goal.create',
    match: [['goal', 'under', ' by '], ['run', '5k', 'save', 'read', 'pay off']],
    intent: 'Set a goal with milestones',
    extract: (text) => {
      const date = deadline(text);
      const title = text.replace(/^(set a goal to|goal:?|i want to)\s*/i, '').replace(/\s+by\s+\w+$/i, '').trim();
      const run = /run|5k/i.test(text);
      const span = date ? (new Date(date).getTime() - Date.now()) / 86_400_000 : 60;
      const items: ReviewItem[] = (run
        ? ['Run 3 km without stopping', 'Run 5 km under 34 minutes', 'Run 5 km under 32 minutes']
        : ['Plan the first step', 'Halfway check-in', 'Final push']
      ).map((t, n) => ({ key: `ms-${n}`, title: t, date: at(Math.round((span * (n + 1)) / 4), 9), type: 'milestone', include: true }));
      return { title: title ? title[0].toUpperCase() + title.slice(1) : 'New goal', date, items };
    },
    describe: (i) => ({ result: `Adds the goal "${i.title}" due ${fmt(i.date)} with ${(i.items as ReviewItem[]).filter((x) => x.include).length} milestones.` }),
    manualHref: '/hubs/t/running',
  },
  {
    id: 'race-event',
    capabilityId: 'personal.reminder.create',
    match: [['race']],
    intent: 'Put a race on the running calendar',
    extract: (text) => ({ title: 'Race day', date: when(text) }),
    describe: (i) => ({ result: `Adds "Race day" on ${fmt(i.date)}.` }),
    manualHref: '/hubs/t/running',
  },
  {
    id: 'bill-remind',
    capabilityId: 'personal.bill.remind',
    match: [['renew', 'renews', 'subscription', 'bill'], ['remind', 'before', 'cancel']],
    intent: 'Remind me before a subscription renews',
    extract: (text) => {
      const s = personalStore.getState();
      const bill = s.records.find((r) => r.type === 'bill' && text.toLowerCase().includes(r.title.split(' ')[0].toLowerCase()));
      const days = Number(/(\d+) days?/.exec(text)?.[1] ?? 3);
      return { title: bill?.title ?? (/(\w+) (renews|subscription)/i.exec(text)?.[1] ?? 'Subscription'), date: bill?.date ?? when(text), days, billId: bill?.id };
    },
    describe: (i) => ({ result: `Reminds you ${i.days} days before "${i.title}" renews on ${fmt(i.date)}, with a note to cancel if you don't want it.` }),
    sources: () => [{ label: 'Money Hub · bills', kind: 'record' }],
    manualHref: '/hubs/t/money',
  },
  {
    id: 'expense',
    capabilityId: 'personal.expense.create',
    match: [['spent', 'i paid', 'log $', 'log a']],
    intent: 'Log spending in Money',
    extract: (text) => {
      const amount = Number(/\$?(\d+(?:\.\d{1,2})?)/.exec(text)?.[1]);
      const what = /on ([\w\s]+?)(?: today| yesterday|$)/i.exec(text)?.[1]?.trim() ?? 'Spending';
      const cat = /lunch|dinner|grocer|coffee|food/i.test(text) ? 'Food' : /gas|bus|train|uber/i.test(text) ? 'Transport' : 'Other';
      return { title: what[0].toUpperCase() + what.slice(1), amount: Number.isNaN(amount) ? undefined : amount, category: cat };
    },
    describe: (i) => ({ result: `Logs $${Number(i.amount).toFixed(2)} for "${i.title}" under ${i.category}.` }),
    manualHref: '/hubs/t/money',
  },
  {
    id: 'journal',
    capabilityId: 'personal.journal.create',
    match: [['journal', 'dear diary', 'note to self']],
    intent: 'Write a private journal entry',
    extract: (text) => ({ title: text.replace(/^(journal|dear diary|note to self)[:,]?\s*/i, '').trim() }),
    describe: (i) => ({ result: `Adds a private entry: "${i.title}". Only you can see it.` }),
    sources: () => [{ label: 'Your words only; Sixth does not read past entries', kind: 'policy' }],
    manualHref: '/hubs/t/journal',
  },
  {
    id: 'follow',
    capabilityId: 'personal.follow.create',
    match: [['follow']],
    intent: 'Follow a topic from official sources',
    extract: (text) => {
      const t = text.toLowerCase();
      const kind = /horror|film|movie|cinema/.test(t) ? 'films' : /jazz|concert|music|band/.test(t) ? 'music' : /5k|race/.test(t) ? 'races' : 'custom';
      const topic = text.replace(/^follow\s+/i, '').replace(/\s+(nearby|near me|within \d+ miles?)$/i, '').trim();
      return { topic: topic ? topic[0].toUpperCase() + topic.slice(1) : '', kind, radius: radiusFrom(text) };
    },
    describe: (i) => ({
      result: `Follows "${i.topic}"${i.kind === 'music' || i.kind === 'races' ? ` within ${i.radius} miles` : ''}. Matches show in Follows and Today; nothing is bought or booked.`,
      preview: [`Sources: ${i.kind === 'films' ? FILMS_SOURCE : i.kind === 'music' ? MUSIC_SOURCE : i.kind === 'races' ? RACES_SOURCE : 'none yet'} (synthetic, official listings only)`, 'Any referral link is disclosed and never changes what you see first.'],
    }),
    manualHref: '/follows',
  },
  {
    id: 'invite',
    capabilityId: 'personal.household.invite',
    match: [['invite']],
    intent: 'Invite someone to the household',
    describe: () => ({ result: 'Invites someone.' }),
    manualHref: '/people',
  },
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
      const hub = t.includes('run') ? 'Running' : t.includes('pay') || t.includes('bill') ? 'Money' : 'Household';
      return { title: strip(text) || 'New task', hub, date: when(text) };
    },
    describe: (i) => ({ result: `Adds "${i.title}" to ${i.hub}${i.date ? `, due ${fmt(i.date)}` : ''}.` }),
    manualHref: '/today',
  },
];

function hubIdFor(template: HubTemplate, fallbackName?: string): string {
  const s = personalStore.getState();
  return (s.hubs.find((h) => h.template === template) ?? s.hubs.find((h) => h.name === fallbackName) ?? s.hubs.find((h) => h.context === 'household') ?? s.hubs[0])?.id ?? '';
}

function ensureHub(template: HubTemplate, ownerId: string): string {
  const existing = hubIdFor(template);
  const s = personalStore.getState();
  if (existing && s.hubs.find((h) => h.id === existing)?.template === template) return existing;
  const fam = s.members.filter((m) => m.status === 'active').map((m) => m.id);
  const h = hubs.create({ ...hubFrom(`hub_${template}_${Date.now().toString(36)}`, template, s.hubs.length, ownerId, fam, 'sixth') });
  return h.id;
}

const householdIds = () => personalStore.getState().members.filter((m) => m.status === 'active').map((m) => m.id);

const STARTERS: Partial<Record<HubTemplate, { type: 'task' | 'event' | 'reminder' | 'goal' | 'habit' | 'bill'; title: string; day: number; h: number }[]>> = {
  running: [{ type: 'event', title: 'Easy 3 km', day: 1, h: 7 }, { type: 'goal', title: 'Run a 5K', day: 60, h: 9 }],
  household: [{ type: 'task', title: 'Plan this week’s meals', day: 0, h: 18 }, { type: 'reminder', title: 'Trash night (edit or import the schedule)', day: 1, h: 19 }],
  school: [{ type: 'task', title: 'Check the school newsletter', day: 0, h: 20 }],
  money: [{ type: 'bill', title: 'Add your first subscription', day: 7, h: 9 }],
  journal: [{ type: 'habit', title: 'Two lines before bed', day: 0, h: 21 }],
  going_out: [{ type: 'event', title: 'Pick a film night', day: 3, h: 19 }],
  custom: [{ type: 'task', title: 'First task', day: 0, h: 17 }],
};

/** Creates approved Hubs and their starter items (used by onboarding and by Sixth). */
export function createHubs(list: ProposedHub[], ownerId: string, createdBy: Hub['createdBy']): Hub[] {
  const s = personalStore.getState();
  const fam = householdIds().length ? householdIds() : [ownerId];
  return list
    .filter((p) => p.include)
    .map((p, n) => {
      const h = hubs.create({
        ...hubFrom(`hub_${p.template}_${Date.now().toString(36)}${n}`, p.template, s.hubs.length + n, ownerId, fam, createdBy, p.name),
        capabilities: p.capabilities,
        context: p.context,
        memberIds: p.context === 'household' ? fam : [],
      });
      for (const st of STARTERS[p.template] ?? []) {
        records.create({
          hubId: h.id,
          type: st.type,
          title: st.title,
          date: at(st.day, st.h),
          done: false,
          stage: 'todo',
          private: p.template === 'journal',
          ownerId,
          sharedWith: p.context === 'household' ? fam.filter((x) => x !== ownerId) : [],
          source: createdBy === 'onboarding' ? 'onboarding' : 'sixth',
          sourceLabel: 'Starter item — delete it if you don’t need it',
        });
      }
      return h;
    });
}

export const personalIntelligence = createIntelligenceAdapter({
  registry: personalRegistry,
  scenarios: personalScenarios,
  handlers: {
    'personal.hub.create': (i, actor) => {
      const made = createHubs(i.hubs as ProposedHub[], actor.id, 'sixth');
      return { message: `Created ${made.map((h) => h.name).join(', ')}.`, result: made };
    },
    'personal.reminder.create': (i, actor) => {
      const r = records.create({ hubId: hubIdFor('household'), type: 'reminder', title: String(i.title), date: String(i.date), ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'todo' });
      return { message: `Reminder set: ${r.title}.`, result: r };
    },
    'personal.task.create': (i, actor) => {
      const tpl: HubTemplate = i.hub === 'Running' ? 'running' : i.hub === 'Money' ? 'money' : 'household';
      const r = records.create({ hubId: hubIdFor(tpl, String(i.hub)), type: 'task', title: String(i.title), date: i.date ? String(i.date) : undefined, done: false, stage: 'todo', ownerId: actor.id, sharedWith: [], source: 'sixth' });
      return { message: `Added to ${String(i.hub)}: ${r.title}.`, result: r };
    },
    'personal.import.schedule': (i, actor) => {
      const items = (i.items as ReviewItem[]).filter((x) => x.include);
      if (!items.length) throw new Error('No dates were selected');
      const school = /newsletter/i.test(String(i.source));
      const hubId = school ? ensureHub(personalStore.getState().hubs.some((h) => h.template === 'school') ? 'school' : 'household', actor.id) : ensureHub('household', actor.id);
      const fam = householdIds();
      items.forEach((x) =>
        records.create(
          {
            hubId,
            type: x.type === 'milestone' ? 'task' : x.type,
            title: x.title,
            date: x.date,
            done: false,
            stage: 'todo',
            recurrence: x.recurrence ?? 'none',
            assigneeId: x.assigneeId,
            ownerId: actor.id,
            sharedWith: fam.filter((m) => m !== actor.id),
            source: 'import_simulated',
            sourceLabel: String(i.source),
          },
          { idempotencyKey: `${school ? 'news' : 'waste'}-${x.key}` },
        ),
      );
      return { message: `Added ${items.length} date${items.length === 1 ? '' : 's'} to the shared household calendar.` };
    },
    'personal.events.find': (i, actor) => {
      const items = (i.items as ReviewItem[]).filter((x) => x.include);
      if (!items.length) throw new Error('No races were selected');
      const hubId = ensureHub('running', actor.id);
      items.forEach((x) => records.create({ hubId, type: 'event', title: x.title, date: x.date, notes: x.meta, ownerId: actor.id, sharedWith: [], source: 'sixth', sourceLabel: RACES_SOURCE, stage: 'todo' }, { idempotencyKey: `race-${x.key}` }));
      return { message: `Added ${items.map((x) => x.title).join(', ')} to Running.` };
    },
    'personal.goal.create': (i, actor) => {
      const hubId = ensureHub(/run|5k/i.test(String(i.title)) ? 'running' : 'custom', actor.id);
      const g = records.create({ hubId, type: 'goal', title: String(i.title), date: String(i.date), progress: 0, ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'doing' });
      for (const m of ((i.items as ReviewItem[]) ?? []).filter((x) => x.include))
        records.create({ hubId, type: 'milestone', title: m.title, date: m.date, parentId: g.id, done: false, ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'todo' });
      return { message: `Goal set: ${g.title}.`, result: g };
    },
    'personal.expense.create': (i, actor) => {
      const r = records.create({ hubId: ensureHub('money', actor.id), type: 'expense', title: String(i.title), amount: Number(i.amount), category: String(i.category ?? 'Other'), date: new Date().toISOString(), ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'done' });
      return { message: `Logged $${Number(i.amount).toFixed(2)} for ${r.title}.` };
    },
    'personal.journal.create': (i, actor) => {
      records.create({ hubId: ensureHub('journal', actor.id), type: 'journal', title: String(i.title), date: new Date().toISOString(), private: true, ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'done' });
      return { message: 'Private journal entry added.' };
    },
    'personal.bill.remind': (i, actor) => {
      const date = new Date(String(i.date));
      const days = Number(i.days);
      const remindAt = new Date(date.getTime() - days * 86_400_000).toISOString();
      const hubId = ensureHub('money', actor.id);
      if (i.billId) records.update(String(i.billId), { remindDaysBefore: days });
      records.create({ hubId, type: 'reminder', title: `${i.title} renews in ${days} days — cancel by then if you don’t want it`, date: remindAt, ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'todo' }, { idempotencyKey: `bill-${i.title}-${days}` });
      return { message: `You’ll be reminded ${days} days before ${i.title} renews.` };
    },
    'personal.follow.create': (i, actor) => {
      const kind = i.kind as 'films' | 'music' | 'races' | 'custom';
      const f = follows.create({
        topic: String(i.topic),
        kind,
        sources: kind === 'films' ? [FILMS_SOURCE] : kind === 'music' ? [MUSIC_SOURCE] : kind === 'races' ? [RACES_SOURCE] : [],
        radiusMiles: kind === 'music' || kind === 'races' ? Number(i.radius) : undefined,
        status: 'active',
        ownerId: actor.id,
        dismissed: [],
        added: [],
      });
      return { message: `Following ${f.topic}.`, result: f };
    },
  },
});

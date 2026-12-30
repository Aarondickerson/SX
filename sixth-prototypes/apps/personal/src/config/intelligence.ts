import { createIntelligenceAdapter, type Scenario } from '@px/intelligence-adapter';
import { at } from '@px/prototype-data';
import { personalRegistry } from './capabilities';
import { NEWSLETTER, RACES_SOURCE, SCHOOL_SOURCE, SOURCES, WASTE_FILE, WASTE_SOURCE, newsletterItems, races, wasteDates, FILMS_SOURCE, MUSIC_SOURCE, type NewsletterPeople } from './fixtures';
import { TEMPLATES, templatesFromText } from './library';
import { hubFrom } from '../data/seed';
import { canSeeHub, editRecordAs, follows, hubs, isAdult, personalStore, records, visibleTo } from '../data/store';
import type { CapabilityKey, Hub, HubTemplate, PersonalState, ProposedHub, Recurrence } from '../data/types';

export { WASTE_SOURCE, SCHOOL_SOURCE, RACES_SOURCE };
export type { ProposedHub };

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

/** A Hub Sixth would create to hold the result. It is part of the proposal and only made when the user applies. */
export interface NewHub {
  template: HubTemplate;
  name: string;
  context: Hub['context'];
  capabilities?: CapabilityKey[];
}

export function proposeHubs(templates: HubTemplate[]): ProposedHub[] {
  const uniq = Array.from(new Set(templates.length ? templates : (['household'] as HubTemplate[])));
  return uniq.map((t) => ({ key: t, template: t, name: TEMPLATES[t].name, capabilities: [...TEMPLATES[t].capabilities], context: TEMPLATES[t].context, include: true, why: TEMPLATES[t].why }));
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/** Days from today a phrase points at, or undefined when it names no day. */
function dayOf(t: string): number | undefined {
  if (/\byesterday\b/.test(t)) return -1;
  if (/\b(tonight|today|this (morning|afternoon|evening))\b/.test(t)) return 0;
  if (/\btomorrow\b/.test(t)) return 1;
  if (/\bnext week\b/.test(t)) return 7;
  const n = /\bin (\d+) days?\b/.exec(t);
  if (n) return Number(n[1]);
  const d = DAYS.findIndex((x) => new RegExp(`\\b${x}\\b`).test(t));
  if (d >= 0) return (d - new Date().getDay() + 7) % 7 || 7;
  return undefined;
}

/** Hour and minute a phrase names: "6pm", "at 6:30 pm", "at 18:00", "noon". */
function timeOf(t: string): [number, number] | undefined {
  if (/\bnoon\b/.test(t)) return [12, 0];
  const ampm = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/.exec(t);
  if (ampm) {
    const h = Number(ampm[1]) % 12 + (ampm[3] === 'pm' ? 12 : 0);
    return [h, Number(ampm[2] ?? 0)];
  }
  const h24 = /\bat (\d{1,2}):(\d{2})\b/.exec(t);
  if (h24) return [Number(h24[1]), Number(h24[2])];
  return undefined;
}

/** A clock time in the phrase that can't exist, such as "25:00" or "13pm". */
function impossibleTime(t: string): string | undefined {
  const h24 = /\b(\d{1,2}):(\d{2})\b(?!\s*(?:am|pm))/i.exec(t);
  if (h24 && (Number(h24[1]) > 23 || Number(h24[2]) > 59)) return h24[0];
  const ampm = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i.exec(t);
  if (ampm && (Number(ampm[1]) === 0 || Number(ampm[1]) > 12 || Number(ampm[2] ?? 0) > 59)) return ampm[0];
  return undefined;
}

const timeProblem = (text: string) => {
  const bad = impossibleTime(text);
  return bad ? [`“${bad}” isn’t a time. Try something like 6pm or 18:00.`] : [];
};

const isPast = (iso: unknown) => typeof iso === 'string' && new Date(iso).getTime() < Date.now() - 60_000;

const pastLine = (iso: unknown) => (isPast(iso) ? ['Heads up: that date has already passed. Check it before you apply.'] : []);

/** How often a phrase says something repeats. */
function recurrenceOf(text: string): Recurrence | undefined {
  const t = text.toLowerCase();
  if (/\b(every other week|biweekly|fortnightly)\b/.test(t)) return 'biweekly';
  if (/\b(every ?day|daily|every (morning|evening|night))\b/.test(t)) return 'daily';
  if (/\b(every week|weekly|every (sun|mon|tues|wednes|thurs|fri|satur)day|on (sun|mon|tues|wednes|thurs|fri|satur)days)\b/.test(t)) return 'weekly';
  if (/\b(every month|monthly)\b/.test(t)) return 'monthly';
  if (/\b(every year|yearly|annually)\b/.test(t)) return 'yearly';
  return undefined;
}

export function when(text: string): string | undefined {
  const t = text.toLowerCase();
  const day = dayOf(t);
  const time = timeOf(t);
  if (day === undefined && !time) return undefined;
  const fallback = /\b(tonight|evening|night)\b/.test(t) ? 19 : /\bmorning\b/.test(t) ? 9 : /\bafternoon\b/.test(t) ? 14 : /\btoday\b/.test(t) ? 17 : 9;
  const [h, m] = time ?? [fallback, 0];
  let d = day ?? 0;
  if (day === undefined && new Date(at(0, h, m)).getTime() <= Date.now()) d = 1;
  return at(d, h, m);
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

const TIME_TAIL = /\s+(?:(?:on|at|for|by|this|next|in|every)\s+)?(?:tonight|tomorrow|today|yesterday|this (?:morning|afternoon|evening)|next week|in \d+ days?|(?:sun|mon|tues|wednes|thurs|fri|satur)day|noon|\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{1,2}:\d{2})\b.*$/i;

const REPEAT_TAIL = /\s+(?:every (?:other )?(?:day|week|month|year|morning|evening|night)|daily|weekly|biweekly|monthly|yearly|annually)\b.*$/i;
/** "every Monday to take out the recycling", "tomorrow morning to stretch": the time comes first, the thing after "to". */
const TIME_LEAD = /^(?:every|each|on|at|by|this|next|tomorrow|tonight|today|noon|in \d+|\d{1,2}(?::\d{2})?\s*(?:am|pm)?|(?:sun|mon|tues|wednes|thurs|fri|satur)day)\b.*?\s+to\s+(.+)$/i;

function strip(text: string): string {
  let t = text.replace(/^(please\s+)?(remind me to|remind me about|remind me|add a task to|add an? (?:event|appointment) for|add|book|schedule|put|set a reminder to)\s+/i, '');
  const lead = TIME_LEAD.exec(t);
  if (lead) t = lead[1];
  return t.replace(TIME_TAIL, '').replace(REPEAT_TAIL, '').replace(/[.!?]$/, '').trim();
}

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/** "forty dollars", "twenty-five bucks", "a hundred dollars". */
function wordAmount(text: string): number | undefined {
  const m = /((?:[a-z]+[\s-]+)+)(?:dollars?|bucks)\b/i.exec(text);
  if (!m) return undefined;
  const words = m[1].toLowerCase().trim().split(/[\s-]+/);
  let i = words.length;
  while (i > 0 && (words[i - 1] in NUMBER_WORDS || ['hundred', 'thousand', 'and', 'a'].includes(words[i - 1]))) i--;
  let total = 0;
  let cur = 0;
  let any = false;
  for (const w of words.slice(i)) {
    if (w in NUMBER_WORDS) (cur += NUMBER_WORDS[w]), (any = true);
    else if (w === 'hundred') (cur = (cur || 1) * 100), (any = true);
    else if (w === 'thousand') (total += (cur || 1) * 1000), (cur = 0), (any = true);
  }
  return any ? total + cur : undefined;
}

function amountOf(text: string): number | undefined {
  const num = /(-)?\$\s?(-)?(\d[\d,]*(?:\.\d{1,2})?)/.exec(text) ?? /(-)?()(\d[\d,]*(?:\.\d{1,2})?)/.exec(text);
  if (num) return Number(num[3].replace(/,/g, '')) * (num[1] || num[2] ? -1 : 1);
  return wordAmount(text);
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const fmt = (iso: unknown) => (typeof iso === 'string' ? new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : 'no date');

const radiusFrom = (t: string) => Number(/within (\d+)/i.exec(t)?.[1] ?? 25);

const state = () => personalStore.getState();
const activeIds = (s: PersonalState) => s.members.filter((m) => m.status === 'active').map((m) => m.id);

interface TargetOpts {
  /** Only the actor's own Hubs (journal, money, running). */
  own?: boolean;
  /** Fall back to any Hub the actor can write to that has this capability. */
  capability?: CapabilityKey;
  /** Name and capabilities for a Hub Sixth would propose when none fits. */
  name?: string;
  capabilities?: CapabilityKey[];
  context?: Hub['context'];
}

export interface Target {
  hub: string;
  hubId?: string;
  newHub?: NewHub;
}

/**
 * Where a Sixth write lands for this actor (P06-D03): their own Hub of the
 * right kind first, then a household Hub they belong to, else a new Hub that
 * the proposal shows and only creates on apply. Never another member's
 * private Hub.
 */
export function targetFor(actorId: string, template: HubTemplate, opts: TargetOpts = {}): Target {
  const s = state();
  const mine = s.hubs.filter((h) => canSeeHub(actorId, h) && (!opts.own || h.ownerId === actorId));
  const ownedFirst = (list: Hub[]) => [...list.filter((h) => h.ownerId === actorId), ...list.filter((h) => h.ownerId !== actorId)];
  const hit = ownedFirst(mine.filter((h) => h.template === template))[0] ?? (opts.capability ? ownedFirst(mine.filter((h) => h.capabilities.includes(opts.capability!)))[0] : undefined);
  if (hit) return { hub: hit.name, hubId: hit.id };
  const name = opts.name ?? TEMPLATES[template].name;
  return { hub: name, newHub: { template, name, context: opts.context ?? TEMPLATES[template].context, capabilities: opts.capabilities } };
}

const newHubLine = (i: Record<string, unknown>) => {
  const n = i.newHub as NewHub | undefined;
  return n ? [`New Hub: ${n.name} · ${n.context === 'household' ? 'shared with the household' : 'just you'} — created only if you apply.`] : [];
};

const into = (i: Record<string, unknown>) => (i.newHub ? `a new ${String(i.hub)} Hub` : String(i.hub));

/** Resolves the proposal's target at apply time; creates the proposed Hub, or refuses if access changed. */
function landing(i: Record<string, unknown>, actorId: string): Hub {
  const s = state();
  const h = s.hubs.find((x) => x.id === i.hubId);
  if (h && canSeeHub(actorId, h)) return h;
  const n = i.newHub as NewHub | undefined;
  if (!n) throw new Error(`You no longer have access to ${String(i.hub)}`);
  const memberIds = n.context === 'household' ? activeIds(s) : [];
  const made = hubFrom(`hub_${n.template}_${Date.now().toString(36)}`, n.template, s.hubs.length, actorId, memberIds, 'sixth', n.name);
  return hubs.create({ ...made, context: n.context, memberIds, capabilities: n.capabilities ?? made.capabilities });
}

const sharedFor = (h: Hub, actorId: string) => (h.context === 'household' ? h.memberIds.filter((m) => m !== actorId) : []);

const isChild = (actorId: string) => state().members.find((m) => m.id === actorId)?.role === 'child';

/**
 * A simulated child's writes to a shared household Hub wait for an adult, the
 * same as adding by hand (guardian control); everyone else's stay private to them.
 */
function placement(h: Hub, actorId: string): { sharedWith: string[]; pendingApproval?: true } {
  return h.context === 'household' && isChild(actorId) ? { sharedWith: sharedFor(h, actorId), pendingApproval: true } : { sharedWith: [] };
}

/** Whether a proposal's target is a household Hub a child would need approval for. */
function heldFor(i: Record<string, unknown>, actorId: string): boolean {
  if (!isChild(actorId)) return false;
  const h = state().hubs.find((x) => x.id === i.hubId);
  return (h?.context ?? (i.newHub as NewHub | undefined)?.context) === 'household';
}

const privacyLine = (i: Record<string, unknown>, actorId: string) =>
  heldFor(i, actorId) ? 'An adult in the household approves it before it’s added (simulated guardian control).' : 'Only you see it until you share it.';

const heldMessage = (title: string, h: Hub) => `Sent to an adult to approve: ${title} in ${h.name}. It’s added once they say yes (simulated guardian control).`;

/** The importing household as it is now: the actor, another active adult, and the first active child. */
function peopleFor(actorId: string): NewsletterPeople {
  const s = state();
  const active = s.members.filter((m) => m.status === 'active');
  const other = active.find((m) => m.id !== actorId && isAdult(m));
  const child = active.find((m) => m.role === 'child');
  return { me: actorId, other: other?.id, child: child ? { id: child.id, first: child.name.split(' ')[0] } : undefined };
}

function schoolTarget(actorId: string): Target {
  const s = state();
  const shared = s.hubs.filter((h) => canSeeHub(actorId, h) && h.context === 'household');
  const hit = shared.find((h) => h.template === 'school') ?? shared.find((h) => h.template === 'household') ?? shared[0];
  if (hit) return { hub: hit.name, hubId: hit.id };
  return { hub: 'School', newHub: { template: 'school', name: 'School', context: 'household' } };
}

function existingRenewalReminder(actorId: string, title: string, days: number) {
  return state().records.find((r) => r.type === 'reminder' && r.ownerId === actorId && r.title.startsWith(`${title} renews in ${days} days`));
}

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
      return { hubs: [{ ...proposeHubs(['custom'])[0], name: cap(name) }] };
    },
    describe: (i) => ({ result: `Creates ${plural((i.hubs as ProposedHub[]).length, 'Hub')}. Review each one, change what it includes, or remove it before applying.` }),
    sources: () => [{ label: 'Capability library', kind: 'policy' }],
    manualHref: '/library',
  },
  {
    id: 'trash-import',
    capabilityId: 'personal.import.schedule',
    match: [['trash', 'garbage', 'recycling', 'waste'], ['schedule', 'import', 'calendar', 'pickup', 'pick-up']],
    intent: 'Turn the waste calendar into household reminders',
    dependsOn: WASTE_SOURCE,
    extract: (_text, req) => {
      const s = state();
      const adults = s.members.filter((m) => m.status === 'active' && isAdult(m)).map((m) => m.id);
      const rota = [req.actor.id, ...adults.filter((m) => m !== req.actor.id)];
      return {
        source: WASTE_FILE.label,
        ...targetFor(req.actor.id, 'household', { capability: 'reminders', context: 'household' }),
        items: wasteDates(4).map((d, n) => ({ key: `waste-${n}`, title: d.title, date: d.date, type: 'reminder', include: true, recurrence: d.recurrence, assigneeId: rota[n % rota.length], quote: WASTE_FILE.summary })),
      };
    },
    describe: (i) => ({ result: `Adds the reminders you keep to ${into(i)}, shared with the household. Nothing is sent to anyone.`, preview: [WASTE_FILE.summary, ...newHubLine(i)] }),
    sources: () => [{ label: WASTE_FILE.label, kind: 'simulated', freshness: '2027 calendar (synthetic)' }],
    manualHref: '/import',
  },
  {
    id: 'newsletter-scan',
    capabilityId: 'personal.import.schedule',
    match: [['newsletter', 'school'], ['import', 'read', 'add', 'dates', 'extract'], ['scan', 'damaged', 'photo']],
    intent: 'Read dates from a scanned newsletter',
    dependsOn: SCHOOL_SOURCE,
    extract: (_text, req) => ({ source: 'Scanned newsletter photo (synthetic, low quality)', ...schoolTarget(req.actor.id), items: newsletterItems(peopleFor(req.actor.id)).slice(0, 2) }),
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
    extract: (_text, req) => ({ source: NEWSLETTER.subject, ...schoolTarget(req.actor.id), items: newsletterItems(peopleFor(req.actor.id)) }),
    describe: (i) => ({ result: `Adds the dates you keep to ${into(i)} and assigns each task to the person you choose. Nothing is sent to the school.`, preview: newHubLine(i) }),
    sources: () => [{ label: `${SCHOOL_SOURCE} (email, synthetic)`, kind: 'simulated', freshness: `From ${NEWSLETTER.from}` }],
    manualHref: '/import',
  },
  {
    id: 'races',
    capabilityId: 'personal.events.find',
    match: [['5k', '10k', 'race', 'races'], ['find', 'search', 'near', 'within', 'look']],
    intent: 'Find races within a radius',
    dependsOn: RACES_SOURCE,
    extract: (text, req) => {
      const radius = radiusFrom(text);
      const distance = /10\s?k/i.test(text) ? '10K' : /5\s?k/i.test(text) ? '5K' : undefined;
      return {
        radius,
        distance: distance ?? 'any distance',
        ...targetFor(req.actor.id, 'running', { own: true }),
        items: races()
          .filter((r) => r.miles <= radius && (!distance || r.distance === distance))
          .map((r) => ({ key: r.id, title: r.name, date: r.date, type: 'event', include: false, meta: `${r.distance} · ${r.town} · ${r.miles} mi · entry ${r.fee}` })),
      };
    },
    describe: (i) => {
      const n = (i.items as ReviewItem[]).length;
      const kind = i.distance === 'any distance' ? 'race' : `${String(i.distance)} race`;
      return { result: `Found ${plural(n, kind)} within ${i.radius} miles. Pick the ones to add to ${into(i)}.`, preview: newHubLine(i) };
    },
    sources: () => [{ label: `${RACES_SOURCE} (synthetic)`, kind: 'simulated', freshness: 'Updated today (simulated)' }],
    manualHref: '/hubs/t/running',
  },
  {
    id: 'goal',
    capabilityId: 'personal.goal.create',
    match: [['goal', 'under', ' by '], ['run', '5k', '10k', 'save', 'read', 'pay off']],
    intent: 'Set a goal with milestones',
    extract: (text, req) => {
      const date = deadline(text);
      const title = text.replace(/^(set a goal to|goal:?|i want to)\s*/i, '').replace(/\s+by\s+\w+$/i, '').trim();
      const run = /run|5k|10k/i.test(text);
      const money = /save|pay off/i.test(text);
      const span = date ? (new Date(date).getTime() - Date.now()) / 86_400_000 : 60;
      const items: ReviewItem[] = (run
        ? ['Run 3 km without stopping', 'Run 5 km under 34 minutes', 'Run 5 km under 32 minutes']
        : ['Plan the first step', 'Halfway check-in', 'Final push']
      ).map((t, n) => ({ key: `ms-${n}`, title: t, date: at(Math.round((span * (n + 1)) / 4), 9), type: 'milestone', include: true }));
      const where = run
        ? targetFor(req.actor.id, 'running', { own: true })
        : money
          ? targetFor(req.actor.id, 'money', { own: true })
          : targetFor(req.actor.id, 'custom', { own: true, name: 'Goals', capabilities: ['goals', 'tasks'], context: 'personal' });
      return { title: cap(title) || 'New goal', date, items, ...where };
    },
    validate: (i, text) => [...timeProblem(text), ...(isPast(i.date) ? ['That deadline has already passed. Pick a future date, like “by June”.'] : [])],
    describe: (i) => ({ result: `Adds the goal "${i.title}" to ${into(i)}, due ${fmt(i.date)}, with ${plural((i.items as ReviewItem[]).filter((x) => x.include).length, 'milestone')}.`, preview: newHubLine(i) }),
    manualHref: '/hubs/t/running',
  },
  {
    id: 'race-event',
    capabilityId: 'personal.reminder.create',
    match: [['race']],
    intent: 'Put a race on the running calendar',
    extract: (text, req) => ({ title: 'Race day', date: when(text), ...targetFor(req.actor.id, 'running', { own: true }) }),
    validate: (_i, text) => timeProblem(text),
    describe: (i) => ({ result: `Adds "Race day" to ${into(i)} on ${fmt(i.date)}.`, preview: newHubLine(i) }),
    manualHref: '/hubs/t/running',
  },
  {
    id: 'bill-remind',
    capabilityId: 'personal.bill.remind',
    match: [['renew', 'renews', 'subscription', 'bill'], ['remind', 'before', 'cancel'], ['renew', 'subscription', 'bill', 'before']],
    intent: 'Remind me before a subscription renews',
    extract: (text, req) => {
      const s = state();
      const me = req.actor.id;
      const bill = s.records.find((r) => r.type === 'bill' && visibleTo(me, r, s.hubs) && text.toLowerCase().includes(r.title.split(' ')[0].toLowerCase()));
      const days = Number(/(\d+) days?/.exec(text)?.[1] ?? 3);
      const title = bill?.title ?? cap(/(\w+) (renews|subscription)/i.exec(text)?.[1] ?? 'Subscription');
      const billHub = bill && s.hubs.find((h) => h.id === bill.hubId && canSeeHub(me, h));
      const where = billHub ? { hub: billHub.name, hubId: billHub.id } : targetFor(me, 'money', { own: true });
      return { title, date: bill?.date ?? when(text), days, billId: bill?.id, alreadyExists: !!existingRenewalReminder(me, title, days), ...where };
    },
    describe: (i) =>
      i.alreadyExists
        ? { result: `You already have a reminder ${i.days} days before "${i.title}" renews. Nothing to add, and nothing is charged.` }
        : { result: `Reminds you ${i.days} days before "${i.title}" renews on ${fmt(i.date)}, with a note to cancel if you don't want it.`, preview: newHubLine(i) },
    sources: () => [{ label: 'Money Hub · bills', kind: 'record' }],
    manualHref: '/hubs/t/money',
  },
  {
    id: 'activity',
    capabilityId: 'personal.activity.log',
    match: [['log', 'ran ', 'did a', 'went for', 'walked', 'swam', 'rode', 'jogged', 'cycled', 'biked'], ['mile', ' mi ', 'km', 'kilomet', 'minute', ' min ', 'hour', 'laps']],
    intent: 'Log a workout you did',
    extract: (text, req) => {
      const t = text.toLowerCase();
      const kind = /swim|swam|laps/.test(t) ? 'swim' : /ride|rode|bike|biked|cycl/.test(t) ? 'ride' : /walk/.test(t) ? 'walk' : 'run';
      const dist = /(\d+(?:\.\d+)?)\s*-?\s*(miles?|mi|km|kilomet(?:er|re)s?)\b/.exec(t);
      const mins = /(\d+)\s*-?\s*(minutes?|min|hours?)\b/.exec(t);
      const unit = dist && /^mi/.test(dist[2]) ? 'mile' : 'km';
      const title = dist ? `${dist[1]} ${unit} ${kind}` : mins ? `${mins[1]}-${/^h/.test(mins[2]) ? 'hour' : 'minute'} ${kind}` : cap(kind);
      const day = dayOf(t);
      const where = kind === 'run' || kind === 'walk' ? targetFor(req.actor.id, 'running', { own: true }) : targetFor(req.actor.id, 'custom', { own: true, name: 'Fitness', capabilities: ['events', 'goals'], context: 'personal' });
      return { title: cap(title), date: day !== undefined && day <= 0 ? at(day, 12) : new Date().toISOString(), ...where };
    },
    validate: (i) => (new Date(String(i.date)).getTime() <= Date.now() + 60_000 ? [] : ['A workout can only be logged once it’s happened. To plan one, ask Sixth to add it to your calendar.']),
    describe: (i) => ({ result: `Logs "${i.title}" as done in ${into(i)}. It isn’t spending, so Money doesn’t change.`, preview: newHubLine(i) }),
    manualHref: '/hubs/t/running',
  },
  {
    id: 'reschedule',
    capabilityId: 'personal.record.reschedule',
    match: [['move ', 'reschedule', 'postpone', 'push '], [' to ', ' until '], ['move ', 'reschedule', 'postpone', 'push ']],
    intent: 'Move something to a new time',
    extract: (text, req) => {
      const m = /(?:move|reschedule|postpone|push)\s+(?:back\s+)?(?:the|my|our)?\s*(.+?)\s+(?:to|until)\s+(.+)$/i.exec(text.replace(/[.!?]$/, ''));
      const name = m?.[1]?.trim() ?? '';
      const target = (m?.[2] ?? '').toLowerCase();
      const s = state();
      const me = req.actor.id;
      const hits = s.records
        .filter((r) => ['event', 'reminder', 'task'].includes(r.type) && !r.done && (r.ownerId === me || visibleTo(me, r, s.hubs)) && name && r.title.toLowerCase().includes(name.toLowerCase()))
        .sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'));
      const rec = hits.find((r) => !isPast(r.date)) ?? hits[0];
      const day = dayOf(target);
      const time = timeOf(target);
      let date: string | undefined;
      if (day !== undefined || time) {
        const was = rec?.date ? new Date(rec.date) : undefined;
        const [h, mi] = time ?? (was ? [was.getHours(), was.getMinutes()] : [9, 0]);
        date = at(day ?? 0, h, mi);
      }
      const hub = rec && s.hubs.find((h) => h.id === rec.hubId);
      return { title: rec?.title ?? cap(name), from: rec?.date, date, recordId: rec?.id, hub: hub?.name, hubId: hub?.id };
    },
    validate: (i, text) => [
      ...timeProblem(text),
      ...(i.recordId ? [] : [`Couldn’t find “${String(i.title)}” in your Hubs. Check the name, or open the Hub and change the date yourself.`]),
      ...(isPast(i.date) ? ['That time has already passed. Pick a time later today or in the future.'] : []),
    ],
    describe: (i, req) => ({
      result: `Moves "${i.title}" in ${String(i.hub)} from ${fmt(i.from)} to ${fmt(i.date)}.`,
      preview: heldFor(i, req.actor.id) && state().records.find((r) => r.id === i.recordId)?.ownerId !== req.actor.id ? ['An adult in the household approves the change first (simulated guardian control).'] : undefined,
    }),
    manualHref: '/today',
  },
  {
    id: 'expense',
    capabilityId: 'personal.expense.create',
    match: [['spent', 'spend', 'i paid', 'paid', 'log', 'bought'], ['$', 'dollar', 'bucks', 'spent', 'paid', 'bought']],
    intent: 'Log spending in Money',
    extract: (text, req) => {
      const amount = amountOf(text);
      const what =
        /\b(?:on|for)\s+(.+?)$/i.exec(text.replace(TIME_TAIL, '').replace(/[.!?]$/, ''))?.[1]?.trim() ??
        /\bbought\s+(?:an?\s+|some\s+)?(.+?)\s+for\b/i.exec(text)?.[1]?.trim() ??
        'Spending';
      const cat = /lunch|dinner|grocer|coffee|food|breakfast|takeout/i.test(text) ? 'Food' : /gas|bus|train|uber|taxi|parking/i.test(text) ? 'Transport' : /shoe|gym|doctor|pharmacy/i.test(text) ? 'Health' : 'Other';
      const day = dayOf(text.toLowerCase());
      return { title: cap(what), amount: amount === undefined || Number.isNaN(amount) ? undefined : amount, category: cat, date: day !== undefined && day <= 0 ? at(day, 12) : new Date().toISOString(), ...targetFor(req.actor.id, 'money', { own: true }) };
    },
    validate: (i) => (Number(i.amount) > 0 ? [] : ['Spending needs an amount above $0. Sixth doesn’t log refunds or negative amounts; add those by hand in Money.']),
    describe: (i) => ({ result: `Logs $${Number(i.amount).toFixed(2)} for "${i.title}" under ${i.category} in ${into(i)}${new Date(String(i.date)).toDateString() !== new Date().toDateString() ? `, dated ${fmt(i.date)}` : ''}.`, preview: newHubLine(i) }),
    manualHref: '/hubs/t/money',
  },
  {
    id: 'journal',
    capabilityId: 'personal.journal.create',
    match: [['journal', 'dear diary', 'note to self']],
    intent: 'Write a private journal entry',
    extract: (text, req) => ({ title: cap(text.replace(/^(add a |write a )?(private )?(journal( entry)?|dear diary|note to self)[:,]?\s*/i, '').trim()), ...targetFor(req.actor.id, 'journal', { own: true, context: 'personal' }) }),
    describe: (i) => ({ result: `Adds a private entry to ${i.newHub ? 'a new Journal Hub of your own' : `your ${String(i.hub)}`}: "${i.title}". Only you can see it.`, preview: newHubLine(i) }),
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
      const kind = /horror|film|movie|cinema/.test(t) ? 'films' : /jazz|concert|music|band/.test(t) ? 'music' : /5k|10k|race/.test(t) ? 'races' : 'custom';
      const topic = text.replace(/^follow\s+/i, '').replace(/\s+(nearby|near me|within \d+ miles?)$/i, '').trim();
      return { topic: cap(topic), kind, radius: radiusFrom(text) };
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
    id: 'event',
    capabilityId: 'personal.event.create',
    match: [
      ['appointment', 'dentist', 'doctor', 'meeting', 'party', 'dinner with', 'lunch with', 'practice', 'recital', 'haircut', 'event', 'game'],
      ['add', 'book', 'schedule', 'put', 'i have', 'we have', "there's", 'there is', ' at ', 'tomorrow', 'today', 'tonight', 'next ', 'this ', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
    ],
    intent: 'Add an appointment or plan to a calendar',
    extract: (text, req) => ({ title: cap(strip(text).replace(/^(?:an?|the)\s+/i, '')) || 'Event', date: when(text), ...targetFor(req.actor.id, 'household', { capability: 'events', context: 'household' }) }),
    validate: (_i, text) => timeProblem(text),
    describe: (i, req) => ({ result: `Adds "${i.title}" to ${into(i)} on ${fmt(i.date)}. ${privacyLine(i, req.actor.id)}`, preview: [...pastLine(i.date), ...newHubLine(i)] }),
    manualHref: '/today',
  },
  {
    id: 'list-add',
    capabilityId: 'personal.collection.add',
    match: [[' list'], ['add', 'put', 'need']],
    intent: 'Add an item to a list',
    extract: (text, req) => {
      const m = /(?:add|put)\s+(.+?)\s+(?:to|on)\s+(?:the|my|our)?\s*(.+?)\s+list\b/i.exec(text) ?? /(?:need)\s+(.+?)\s+(?:for|on)\s+(?:the|my|our)?\s*(.+?)\s+list\b/i.exec(text);
      const item = cap(m?.[1]?.trim() ?? '');
      const name = m?.[2]?.trim() ?? '';
      const s = state();
      const me = req.actor.id;
      const list = s.records.find((r) => r.type === 'collection' && (r.ownerId === me || visibleTo(me, r, s.hubs)) && name && r.title.toLowerCase().includes(name.toLowerCase()));
      const listTitle = list?.title ?? `${cap(name) || 'Shopping'} list`;
      const where = list ? { hub: s.hubs.find((h) => h.id === list.hubId)?.name ?? '', hubId: list.hubId } : targetFor(me, 'household', { capability: 'collections', context: 'household' });
      return { item, list: listTitle, listId: list?.id, ...where };
    },
    describe: (i, req) => ({ result: i.listId ? `Adds "${i.item}" to ${i.list}.` : `Starts a new list "${i.list}" in ${into(i)} with "${i.item}" on it.${heldFor(i, req.actor.id) ? ` ${privacyLine(i, req.actor.id)}` : ''}`, preview: newHubLine(i) }),
    manualHref: '/today',
  },
  {
    id: 'reminder',
    capabilityId: 'personal.reminder.create',
    match: [['remind'], ['remind']],
    intent: 'Set a reminder that shows in Today',
    extract: (text, req) => ({ title: cap(strip(text)) || 'Reminder', date: when(text), recurrence: recurrenceOf(text), ...targetFor(req.actor.id, 'household', { capability: 'reminders', context: 'household' }) }),
    validate: (i, text) => [...timeProblem(text), ...(isPast(i.date) && !i.recurrence ? ['That time has already passed. Pick a time later today or in the future.'] : [])],
    describe: (i, req) => ({ result: `Adds the reminder "${i.title}" for ${fmt(i.date)}${i.recurrence ? `, repeating ${String(i.recurrence)}` : ''} in ${into(i)}. ${privacyLine(i, req.actor.id)}`, preview: newHubLine(i) }),
    manualHref: '/today',
  },
  {
    id: 'task',
    capabilityId: 'personal.task.create',
    match: [['add', 'task', 'todo', 'to-do', 'need to']],
    intent: 'Add a task to the right Hub',
    extract: (text, req) => {
      const t = text.toLowerCase();
      const tpl: HubTemplate = /\brun/.test(t) ? 'running' : /\bpay\b|bill/.test(t) ? 'money' : 'household';
      return { title: cap(strip(text).replace(/^(?:i\s+)?need to\s+/i, '')) || 'New task', date: when(text), recurrence: recurrenceOf(text), ...targetFor(req.actor.id, tpl, { capability: 'tasks', own: tpl !== 'household', context: tpl === 'household' ? 'household' : undefined }) };
    },
    validate: (_i, text) => timeProblem(text),
    describe: (i, req) => ({ result: `Adds "${i.title}" to ${into(i)}${i.date ? `, due ${fmt(i.date)}` : ''}${i.recurrence ? `, repeating ${String(i.recurrence)}` : ''}. ${privacyLine(i, req.actor.id)}`, preview: [...pastLine(i.date), ...newHubLine(i)] }),
    manualHref: '/today',
  },
];

const STARTERS: Partial<Record<HubTemplate, { type: 'task' | 'event' | 'reminder' | 'goal' | 'habit' | 'bill'; title: string; day: number; h: number }[]>> = {
  running: [{ type: 'event', title: 'Easy 3 km', day: 1, h: 7 }, { type: 'goal', title: 'Run a 5K', day: 60, h: 9 }],
  household: [{ type: 'task', title: 'Plan this week’s meals', day: 0, h: 18 }, { type: 'reminder', title: 'Trash night (edit or import the schedule)', day: 1, h: 19 }],
  school: [{ type: 'task', title: 'Check the school newsletter', day: 0, h: 20 }],
  journal: [{ type: 'habit', title: 'Two lines before bed', day: 0, h: 21 }],
  going_out: [{ type: 'event', title: 'Pick a film night', day: 3, h: 19 }],
  custom: [{ type: 'task', title: 'First task', day: 0, h: 17 }],
};

/** Creates approved Hubs and their starter items (used by onboarding and by Sixth). */
export function createHubs(list: ProposedHub[], ownerId: string, createdBy: Hub['createdBy']): Hub[] {
  const s = state();
  const fam = activeIds(s).length ? activeIds(s) : [ownerId];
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
      const h = landing(i, actor.id);
      const r = records.create({ hubId: h.id, type: 'reminder', title: String(i.title), date: String(i.date), recurrence: (i.recurrence as Recurrence | undefined) ?? 'none', ownerId: actor.id, ...placement(h, actor.id), source: 'sixth', stage: 'todo' });
      return { message: r.pendingApproval ? heldMessage(r.title, h) : `Reminder set in ${h.name}: ${r.title}.`, result: r };
    },
    'personal.collection.add': (i, actor) => {
      const s = state();
      const entry = { id: `ent_${Date.now().toString(36)}`, text: String(i.item) };
      const list = s.records.find((r) => r.id === i.listId);
      if (list) {
        if (list.ownerId !== actor.id && !list.sharedWith.includes(actor.id)) throw new Error(`You no longer have access to ${list.title}`);
        const member = s.members.find((m) => m.id === actor.id);
        const out = member ? editRecordAs(member, list, { entries: [...(list.pendingEdit?.changes.entries ?? list.entries ?? []), entry] }) : 'saved';
        return { message: out === 'held' ? `Asked an adult to add ${entry.text} to ${list.title}. It shows once they approve.` : `Added ${entry.text} to ${list.title}.` };
      }
      const h = landing(i, actor.id);
      const hold = placement(h, actor.id);
      records.create({ hubId: h.id, type: 'collection', title: String(i.list), entries: [entry], ownerId: actor.id, sharedWith: sharedFor(h, actor.id), pendingApproval: hold.pendingApproval, source: 'sixth', stage: 'doing' });
      return { message: hold.pendingApproval ? heldMessage(String(i.list), h) : `Started ${String(i.list)} in ${h.name}.` };
    },
    'personal.event.create': (i, actor) => {
      const h = landing(i, actor.id);
      const r = records.create({ hubId: h.id, type: 'event', title: String(i.title), date: String(i.date), ownerId: actor.id, ...placement(h, actor.id), source: 'sixth', stage: 'todo' });
      return { message: r.pendingApproval ? heldMessage(r.title, h) : `Added to ${h.name}: ${r.title}.`, result: r };
    },
    'personal.task.create': (i, actor) => {
      const h = landing(i, actor.id);
      const r = records.create({ hubId: h.id, type: 'task', title: String(i.title), date: i.date ? String(i.date) : undefined, recurrence: (i.recurrence as Recurrence | undefined) ?? 'none', done: false, stage: 'todo', ownerId: actor.id, ...placement(h, actor.id), source: 'sixth' });
      return { message: r.pendingApproval ? heldMessage(r.title, h) : `Added to ${h.name}: ${r.title}.`, result: r };
    },
    'personal.activity.log': (i, actor) => {
      const h = landing(i, actor.id);
      const r = records.create({ hubId: h.id, type: 'event', title: String(i.title), date: String(i.date), done: true, stage: 'done', notes: 'Logged with Sixth', ownerId: actor.id, ...placement(h, actor.id), source: 'sixth' });
      return { message: `Logged ${r.title} in ${h.name}. Money is unchanged.`, result: r };
    },
    'personal.record.reschedule': (i, actor) => {
      const s = state();
      const rec = s.records.find((r) => r.id === i.recordId);
      const member = s.members.find((m) => m.id === actor.id);
      if (!rec || !member || !(rec.ownerId === actor.id || visibleTo(actor.id, rec, s.hubs))) throw new Error(`You no longer have access to ${String(i.title)}`);
      const out = editRecordAs(member, rec, { date: String(i.date) });
      return { message: out === 'held' ? `Asked an adult to move ${rec.title} to ${fmt(i.date)}. It changes once they approve.` : `Moved ${rec.title} to ${fmt(i.date)}.`, result: rec };
    },
    'personal.import.schedule': (i, actor) => {
      const items = (i.items as ReviewItem[]).filter((x) => x.include);
      if (!items.length) throw new Error('No dates were selected');
      const school = /newsletter/i.test(String(i.source));
      const h = landing(i, actor.id);
      const shared = sharedFor(h, actor.id);
      items.forEach((x) =>
        records.create(
          {
            hubId: h.id,
            type: x.type === 'milestone' ? 'task' : x.type,
            title: x.title,
            date: x.date,
            done: false,
            stage: 'todo',
            recurrence: x.recurrence ?? 'none',
            assigneeId: x.assigneeId,
            ownerId: actor.id,
            sharedWith: shared,
            source: 'import_simulated',
            sourceLabel: String(i.source),
          },
          { idempotencyKey: `${school ? 'news' : 'waste'}-${h.id}-${x.key}` },
        ),
      );
      return { message: `Added ${plural(items.length, 'date')} to ${h.name}${shared.length ? ', shared with the household' : ''}.` };
    },
    'personal.events.find': (i, actor) => {
      const items = (i.items as ReviewItem[]).filter((x) => x.include);
      if (!items.length) throw new Error('No races were selected');
      const h = landing(i, actor.id);
      items.forEach((x) => records.create({ hubId: h.id, type: 'event', title: x.title, date: x.date, notes: x.meta, ownerId: actor.id, sharedWith: [], source: 'sixth', sourceLabel: RACES_SOURCE, stage: 'todo' }, { idempotencyKey: `race-${h.id}-${x.key}` }));
      return { message: `Added ${items.map((x) => x.title).join(', ')} to ${h.name}.` };
    },
    'personal.goal.create': (i, actor) => {
      const h = landing(i, actor.id);
      const g = records.create({ hubId: h.id, type: 'goal', title: String(i.title), date: String(i.date), progress: 0, ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'doing' });
      for (const m of ((i.items as ReviewItem[]) ?? []).filter((x) => x.include))
        records.create({ hubId: h.id, type: 'milestone', title: m.title, date: m.date, parentId: g.id, done: false, ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'todo' });
      return { message: `Goal set in ${h.name}: ${g.title}.`, result: g };
    },
    'personal.expense.create': (i, actor) => {
      const h = landing(i, actor.id);
      const r = records.create({ hubId: h.id, type: 'expense', title: String(i.title), amount: Number(i.amount), category: String(i.category ?? 'Other'), date: String(i.date ?? new Date().toISOString()), ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'done' });
      return { message: `Logged $${Number(i.amount).toFixed(2)} for ${r.title} in ${h.name}.` };
    },
    'personal.journal.create': (i, actor) => {
      const h = landing(i, actor.id);
      if (h.ownerId !== actor.id) throw new Error('Journal entries only go in your own Journal');
      records.create({ hubId: h.id, type: 'journal', title: String(i.title), date: new Date().toISOString(), private: true, ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'done' });
      return { message: `Private entry added to your ${h.name}.` };
    },
    'personal.bill.remind': (i, actor) => {
      const days = Number(i.days);
      if (existingRenewalReminder(actor.id, String(i.title), days)) return { message: `You already have a reminder ${days} days before ${i.title} renews. Nothing changed.`, result: { noop: true } };
      const date = new Date(String(i.date));
      const soonest = new Date();
      soonest.setMinutes(0, 0, 0);
      soonest.setHours(soonest.getHours() + 1);
      const remindAt = new Date(Math.max(date.getTime() - days * 86_400_000, soonest.getTime())).toISOString();
      const h = landing(i, actor.id);
      if (i.billId) records.update(String(i.billId), { remindDaysBefore: days });
      records.create({ hubId: h.id, type: 'reminder', title: `${i.title} renews in ${days} days — cancel by then if you don’t want it`, date: remindAt, ownerId: actor.id, sharedWith: [], source: 'sixth', stage: 'todo' });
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

/** Simulation switches live in prototype state so they survive a reload. */
function syncSimulation() {
  const a = personalIntelligence;
  const sim = state().sim ?? { outage: false, offline: [] };
  if (a.isOutage() !== sim.outage) a.setOutage(sim.outage);
  for (const src of SOURCES) {
    const on = !sim.offline.includes(src);
    if (a.isSourceAvailable(src) !== on) a.setSourceAvailable(src, on);
  }
}
syncSimulation();
personalStore.subscribe(syncSimulation);

export function setSimulation(next: Partial<PersonalState['sim']>) {
  personalStore.setState((s) => ({ ...s, sim: { ...(s.sim ?? { outage: false, offline: [] }), ...next } }));
}

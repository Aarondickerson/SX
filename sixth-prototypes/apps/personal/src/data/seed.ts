import { at } from '@px/prototype-data';
import { TEMPLATES } from '../config/library';
import type { Hub, HubTemplate, PersonalState, Plan, Prefs } from './types';

/** Synthetic household. Every person is invented; the child account is simulated. */

const plan = (): Plan => ({
  tier: 'free',
  introUnits: 200,
  introEndsAt: at(23, 23, 59),
  prepaidCents: 0,
  paymentAuthorized: false,
  payg: false,
  monthlyLimitCents: null,
  alertAt: 0.8,
  usage: [],
});

/** The demo's past week of Sixth use; the meter is the sum of these rows. */
const DEMO_USAGE: [string, number, number, number][] = [
  ['Create Hubs', 3, -7, 9],
  ['Import dates from a schedule', 6, -6, 19],
  ['Find races nearby', 2, -5, 7],
  ['Set a goal', 2, -5, 7],
  ['Log spending', 1, -4, 13],
  ['Remind me before a renewal', 1, -4, 20],
  ['Import dates from a schedule', 6, -3, 18],
  ['Write a journal entry', 1, -3, 21],
  ['Set a reminder', 1, -2, 9],
  ['Follow a topic', 1, -2, 19],
  ['Log spending', 1, -1, 12],
  ['Add a task', 1, -1, 17],
];

export const DEFAULT_PREFS: Prefs = Object.freeze({ attention: 'balanced', sixthReadsJournal: false });

const base = (): Omit<PersonalState, 'account' | 'onboarding' | 'members' | 'hubs' | 'records' | 'follows' | 'notifications' | 'memories'> => ({
  actingId: 'mem_maya',
  brandKits: {},
  prefsBy: {},
  sim: { outage: false, offline: [] },
  plan: plan(),
  concepts: { aLayout: 0, bOrder: [], bHidden: [], bLog: [] },
});

/** First launch: no account yet, so onboarding starts from the welcome preview (P04-D05). */
export function seedFresh(): PersonalState {
  return {
    ...base(),
    account: { status: 'none', name: '', email: '' },
    onboarding: { status: 'not_started', step: 0, intents: [], note: '' },
    members: [],
    hubs: [],
    records: [],
    follows: [],
    memories: [],
    notifications: [],
  };
}

export function hubFrom(id: string, template: HubTemplate, order: number, ownerId: string, memberIds: string[], createdBy: Hub['createdBy'] = 'user', name?: string): Hub {
  const t = TEMPLATES[template];
  return {
    id,
    name: name ?? t.name,
    template,
    capabilities: [...t.capabilities],
    view: t.view,
    context: t.context,
    ownerId,
    memberIds: t.context === 'household' ? memberIds : [],
    createdBy,
    style: { ...t.style },
    order,
  };
}

/** A lived-in household for review: the four brief Hubs with records in every View. */
export function seedDemo(): PersonalState {
  const fam = ['mem_maya', 'mem_sam', 'mem_leo'];
  return {
    ...base(),
    plan: { ...plan(), usage: DEMO_USAGE.map(([label, units, day, h], n) => ({ id: `use_${n + 1}`, at: at(day, h), label, units, cost: units, paidFrom: 'allowance' as const })).reverse() },
    account: { status: 'created', name: 'Maya Thompson', email: 'maya@example.test', createdAt: at(-7, 9) },
    onboarding: { status: 'done', step: 5, intents: ['household', 'running', 'money', 'journal'], note: '', startedAt: at(-7, 9), finishedAt: at(-7, 9, 2) },
    members: [
      { id: 'mem_maya', name: 'Maya Thompson', role: 'owner', status: 'active' },
      { id: 'mem_sam', name: 'Sam Thompson', role: 'adult', status: 'active', invitedVia: 'email', contact: 'sam@example.test' },
      { id: 'mem_leo', name: 'Leo Thompson', role: 'child', status: 'active', simulated: true },
      { id: 'mem_rosa', name: 'Rosa Diaz', role: 'adult', status: 'invited', invitedVia: 'phone', contact: '(555) 010-4477', invitedAt: at(-1, 10) },
    ],
    hubs: [
      hubFrom('hub_running', 'running', 0, 'mem_maya', [], 'onboarding'),
      hubFrom('hub_household', 'household', 1, 'mem_maya', fam, 'onboarding'),
      hubFrom('hub_journal', 'journal', 2, 'mem_maya', [], 'onboarding'),
      hubFrom('hub_money', 'money', 3, 'mem_maya', [], 'onboarding'),
    ],
    records: [
      { id: 'rec_1', hubId: 'hub_running', type: 'event', title: 'Easy 5 km', date: at(0, 7), ownerId: 'mem_maya', sharedWith: [], source: 'manual', stage: 'todo' },
      { id: 'rec_2', hubId: 'hub_running', type: 'goal', title: 'Run a 5K under 30 minutes', date: at(60), progress: 35, ownerId: 'mem_maya', sharedWith: [], source: 'manual', stage: 'doing' },
      { id: 'rec_2a', hubId: 'hub_running', type: 'milestone', title: 'Run 3 km without stopping', parentId: 'rec_2', date: at(-5), done: true, ownerId: 'mem_maya', sharedWith: [], source: 'manual', stage: 'done' },
      { id: 'rec_2b', hubId: 'hub_running', type: 'milestone', title: 'Run 5 km under 34 minutes', parentId: 'rec_2', date: at(20), done: false, ownerId: 'mem_maya', sharedWith: [], source: 'manual', stage: 'todo' },
      { id: 'rec_2c', hubId: 'hub_running', type: 'routine', title: 'Long run', date: at(3, 8), recurrence: 'weekly', ownerId: 'mem_maya', sharedWith: [], source: 'manual', stage: 'todo' },
      { id: 'rec_3', hubId: 'hub_household', type: 'task', title: 'Pack Leo’s lunch', date: at(0, 7, 30), done: false, stage: 'todo', assigneeId: 'mem_sam', ownerId: 'mem_sam', sharedWith: fam, source: 'manual' },
      { id: 'rec_4', hubId: 'hub_household', type: 'event', title: 'Dentist — Leo', date: at(0, 16, 30), assigneeId: 'mem_maya', ownerId: 'mem_maya', sharedWith: fam, source: 'manual', stage: 'todo', attachments: [{ id: 'att_1', name: 'appointment-card.pdf', size: 48_213, type: 'application/pdf', addedAt: at(-3, 10), addedBy: 'mem_maya' }] },
      { id: 'rec_4b', hubId: 'hub_household', type: 'collection', title: 'Weekend packing list', date: at(4, 9), ownerId: 'mem_maya', sharedWith: fam, source: 'manual', stage: 'doing', entries: [{ id: 'ent_1', text: 'Sunscreen', done: true }, { id: 'ent_2', text: 'Leo’s swim kit' }, { id: 'ent_3', text: 'Snacks for the drive' }] },
      { id: 'rec_5', hubId: 'hub_household', type: 'task', title: 'Tidy room', date: at(0, 18), done: false, stage: 'todo', assigneeId: 'mem_leo', ownerId: 'mem_maya', sharedWith: fam, source: 'manual' },
      { id: 'rec_6', hubId: 'hub_household', type: 'reminder', title: 'Water the plants', date: at(1, 9), recurrence: 'weekly', ownerId: 'mem_sam', sharedWith: fam, source: 'manual', stage: 'todo' },
      { id: 'rec_6b', hubId: 'hub_household', type: 'task', title: 'Book HOA clubhouse for Leo’s party', date: at(5, 12), done: false, stage: 'doing', assigneeId: 'mem_maya', ownerId: 'mem_maya', sharedWith: fam, source: 'manual' },
      { id: 'rec_6c', hubId: 'hub_household', type: 'event', title: 'HOA annual meeting', date: at(8, 19), ownerId: 'mem_sam', sharedWith: fam, source: 'manual', stage: 'todo' },
      { id: 'rec_6d', hubId: 'hub_household', type: 'note', title: 'Birthday gift ideas for Sam', ownerId: 'mem_maya', private: true, sharedWith: [], source: 'manual', stage: 'todo' },
      { id: 'rec_7', hubId: 'hub_journal', type: 'journal', title: 'Slept badly; a short walk helped', notes: 'Synthetic entry.', date: at(-1, 21), ownerId: 'mem_maya', private: true, sharedWith: [], source: 'manual', stage: 'done' },
      { id: 'rec_7b', hubId: 'hub_journal', type: 'habit', title: 'Ten minutes outside', date: at(0, 12), recurrence: 'daily', done: false, ownerId: 'mem_maya', private: true, sharedWith: [], source: 'manual', stage: 'todo' },
      { id: 'rec_8', hubId: 'hub_money', type: 'expense', title: 'Groceries', amount: 84.2, category: 'Food', date: at(-1, 17), ownerId: 'mem_maya', sharedWith: [], source: 'manual', stage: 'done' },
      { id: 'rec_8b', hubId: 'hub_money', type: 'expense', title: 'Running shoes', amount: 110, category: 'Health', date: at(-4, 13), ownerId: 'mem_maya', sharedWith: [], source: 'manual', stage: 'done' },
      { id: 'rec_8c', hubId: 'hub_money', type: 'expense', title: 'Lunch out', amount: 12.5, category: 'Food', date: at(-2, 12), ownerId: 'mem_maya', sharedWith: [], source: 'manual', stage: 'done' },
      { id: 'rec_9', hubId: 'hub_money', type: 'bill', title: 'Streamly subscription', date: at(3, 9), amount: 15.99, recurrence: 'monthly', ownerId: 'mem_maya', sharedWith: [], source: 'manual', stage: 'todo' },
      { id: 'rec_9b', hubId: 'hub_money', type: 'bill', title: 'Gym membership', date: at(12, 9), amount: 39, recurrence: 'monthly', remindDaysBefore: 3, ownerId: 'mem_maya', sharedWith: [], source: 'manual', stage: 'todo' },
    ],
    follows: [
      { id: 'fol_1', topic: 'Horror films', kind: 'films', sources: ['Creekside Cinema listings'], status: 'active', ownerId: 'mem_maya', dismissed: [], added: [] },
    ],
    memories: [{ id: 'mmy_1', text: 'Prefers morning runs before 8 AM.', scope: 'personal', ownerId: 'mem_maya' }],
    notifications: [
      { id: 'ntf_1', kind: 'attention', title: 'Streamly renews in 3 days', body: '$15.99 (synthetic). Cancel by then if you don’t want it.', href: '/hubs/hub_money', createdAt: at(0, 7), read: false, recordId: 'rec_9' },
      { id: 'ntf_2', kind: 'update', title: 'Rosa hasn’t accepted your invitation yet', body: 'Invited by phone yesterday (simulated).', href: '/people', createdAt: at(-1, 10), read: false },
      { id: 'ntf_3', kind: 'update', title: 'Sam completed “Buy milk”', createdAt: at(-1, 18), read: true },
    ],
  };
}

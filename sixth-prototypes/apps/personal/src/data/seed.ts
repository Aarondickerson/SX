import { at } from '@px/prototype-data';
import type { PersonalState } from './types';

/** Synthetic household. Every person is invented; the child account is simulated. */
export const DEFAULT_KIT = { name: 'Sixth default', accent: '#1D4ED8', heading: 'Geist', tone: 'calm' } as const;

export function seedPersonal(): PersonalState {
  return {
    profile: { id: 'mem_maya', name: 'Maya Thompson', onboarded: true, readiness: 60 },
    brandKit: { ...DEFAULT_KIT },
    members: [
      { id: 'mem_maya', name: 'Maya Thompson', role: 'owner', status: 'active' },
      { id: 'mem_sam', name: 'Sam Thompson', role: 'adult', status: 'active' },
      { id: 'mem_leo', name: 'Leo Thompson', role: 'child', status: 'active', simulated: true },
    ],
    hubs: [
      { id: 'hub_running', name: 'Running', kind: 'running', view: 'agenda' },
      { id: 'hub_household', name: 'Household', kind: 'household', view: 'list' },
      { id: 'hub_journal', name: 'Journal', kind: 'journal', view: 'list' },
      { id: 'hub_money', name: 'Money', kind: 'money', view: 'list' },
    ],
    records: [
      { id: 'rec_1', hubId: 'hub_running', type: 'event', title: 'Easy 5 km', date: at(0, 7), ownerId: 'mem_maya', sharedWith: [], source: 'manual' },
      { id: 'rec_2', hubId: 'hub_running', type: 'goal', title: 'Run a 5K under 30 minutes', date: at(60), ownerId: 'mem_maya', sharedWith: [], source: 'manual' },
      { id: 'rec_3', hubId: 'hub_household', type: 'task', title: 'Pack Leo’s field-trip lunch', date: at(0, 7, 30), done: false, stage: 'todo', ownerId: 'mem_sam', sharedWith: ['mem_maya'], source: 'manual' },
      { id: 'rec_4', hubId: 'hub_household', type: 'event', title: 'Parent–teacher conference', date: at(0, 16, 30), ownerId: 'mem_maya', sharedWith: ['mem_sam'], source: 'manual' },
      { id: 'rec_5', hubId: 'hub_household', type: 'task', title: 'Leo: tidy room', date: at(0, 18), done: false, stage: 'todo', ownerId: 'mem_leo', sharedWith: ['mem_maya', 'mem_sam'], source: 'manual' },
      { id: 'rec_6', hubId: 'hub_household', type: 'reminder', title: 'Recycling goes out tonight', date: at(0, 19), ownerId: 'mem_maya', sharedWith: ['mem_sam'], source: 'manual' },
      { id: 'rec_7', hubId: 'hub_journal', type: 'note', title: 'Slept badly; short walk helped', date: at(-1, 21), ownerId: 'mem_maya', private: true, sharedWith: [], source: 'manual' },
      { id: 'rec_8', hubId: 'hub_money', type: 'expense', title: 'Groceries', amount: 84.2, date: at(-1, 17), ownerId: 'mem_maya', sharedWith: ['mem_sam'], source: 'manual' },
      { id: 'rec_9', hubId: 'hub_money', type: 'reminder', title: 'Streaming subscription renews', date: at(3, 9), amount: 15.99, ownerId: 'mem_maya', sharedWith: [], source: 'manual' },
    ],
    plan: { tier: 'free', introUnits: 200, usedUnits: 14, introEndsAt: at(23), prepaidBalance: 0 },
    notifications: [
      { id: 'ntf_1', kind: 'attention', title: 'Subscription renews in 3 days', body: 'Streaming · $15.99 (synthetic)', href: '/hubs/hub_money', createdAt: at(0, 7), read: false, recordId: 'rec_9' },
      { id: 'ntf_2', kind: 'update', title: 'Sam completed “Buy milk”', createdAt: at(-1, 18), read: true },
    ],
  };
}

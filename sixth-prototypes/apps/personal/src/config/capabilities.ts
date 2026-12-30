import { createRegistry, type Actor, type CapabilityContract } from '@px/shared-capabilities';
import type { Member } from '../data/types';

const cost = (units: number) => ({ units, display: `$${(units / 100).toFixed(2)}` });

const base = { version: 1, product: 'personal' as const, idempotent: true };

/**
 * Personal capability library (P02-D03) with risk-based authority (P03-D06).
 * One contract serves both the manual control and Sixth (P06-D02).
 */
const contracts: CapabilityContract[] = [
  { ...base, id: 'personal.hub.create', label: 'Create Hubs', summary: 'Creates Hubs from the capability library, with a few starter items you can delete.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'hubs', label: 'Hubs', type: 'reference', required: true }], requires: ['records.write'], intelligenceCost: cost(3) },
  { ...base, id: 'personal.task.create', label: 'Add a task', summary: 'Adds a task to a Hub.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'title', label: 'Task', type: 'text', required: true }, { key: 'hub', label: 'Hub', type: 'text', required: true }, { key: 'date', label: 'When', type: 'datetime' }, { key: 'recurrence', label: 'Repeats', type: 'text' }], requires: ['records.write'], intelligenceCost: cost(1) },
  { ...base, id: 'personal.event.create', label: 'Add an event', summary: 'Adds an appointment or plan to a Hub calendar.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'title', label: 'Event', type: 'text', required: true }, { key: 'date', label: 'When', type: 'datetime', required: true }], requires: ['records.write'], intelligenceCost: cost(1) },
  { ...base, id: 'personal.collection.add', label: 'Add to a list', summary: 'Adds an item to a Collection such as a shopping or packing list.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'item', label: 'Item', type: 'text', required: true }, { key: 'list', label: 'List', type: 'text', required: true }], requires: ['records.write'], intelligenceCost: cost(1) },
  { ...base, id: 'personal.reminder.create', label: 'Set a reminder', summary: 'Adds a reminder that shows in Today.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'title', label: 'Reminder', type: 'text', required: true }, { key: 'date', label: 'When', type: 'datetime', required: true }, { key: 'recurrence', label: 'Repeats', type: 'text' }], requires: ['records.write'], intelligenceCost: cost(1) },
  { ...base, id: 'personal.import.schedule', label: 'Import dates from a schedule', summary: 'Reads a schedule or newsletter and adds the dates you approve to the shared household calendar.', context: 'household', risk: 'consequential', confirm: true, surfaces: ['direct', 'intelligence'], inputs: [{ key: 'source', label: 'Source', type: 'text', required: true }, { key: 'items', label: 'Dates found', type: 'reference', required: true }], requires: ['household.write'], simulated: true, intelligenceCost: cost(6) },
  { ...base, id: 'personal.events.find', label: 'Find races nearby', summary: 'Searches race listings within a radius and adds the ones you pick to your running calendar.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'radius', label: 'Radius (miles)', type: 'number', required: true }, { key: 'items', label: 'Races', type: 'reference', required: true }], requires: ['records.write'], simulated: true, intelligenceCost: cost(2) },
  { ...base, id: 'personal.goal.create', label: 'Set a goal', summary: 'Adds a goal with a deadline and milestones.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'title', label: 'Goal', type: 'text', required: true }, { key: 'date', label: 'Deadline', type: 'datetime', required: true }, { key: 'items', label: 'Milestones', type: 'reference' }], requires: ['records.write'], intelligenceCost: cost(2) },
  { ...base, id: 'personal.expense.create', label: 'Log spending', summary: 'Adds a manual spending entry to Money.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'title', label: 'What', type: 'text', required: true }, { key: 'amount', label: 'Amount', type: 'number', required: true }, { key: 'category', label: 'Category', type: 'text' }], requires: ['records.write'], intelligenceCost: cost(1) },
  { ...base, id: 'personal.activity.log', label: 'Log a workout', summary: 'Records a run, walk, ride or swim you did. It is not spending, so Money does not change.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'title', label: 'Workout', type: 'text', required: true }, { key: 'date', label: 'When', type: 'datetime', required: true }], requires: ['records.write'], intelligenceCost: cost(1) },
  { ...base, id: 'personal.record.reschedule', label: 'Move to a new time', summary: 'Changes the date of an event, reminder or task you can edit. A child account asks an adult first.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'title', label: 'What', type: 'text', required: true }, { key: 'from', label: 'Was', type: 'datetime' }, { key: 'date', label: 'Moves to', type: 'datetime', required: true }], requires: ['records.write'], intelligenceCost: cost(1) },
  { ...base, id: 'personal.journal.create', label: 'Write a journal entry', summary: 'Adds a private journal entry. Only you can see it.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'title', label: 'Entry', type: 'text', required: true }], requires: ['records.write'], intelligenceCost: cost(1) },
  { ...base, id: 'personal.bill.remind', label: 'Remind me before a renewal', summary: 'Adds reminders before a subscription renews, with a cancel-by date.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'title', label: 'Subscription', type: 'text', required: true }, { key: 'date', label: 'Renews', type: 'datetime', required: true }, { key: 'days', label: 'Days before', type: 'number', required: true }], requires: ['records.write'], intelligenceCost: cost(1) },
  { ...base, id: 'personal.follow.create', label: 'Follow a topic', summary: 'Watches official sources for a topic and shows relevant matches. Nothing is bought or booked.', context: 'personal', risk: 'reversible', surfaces: ['direct', 'intelligence'], inputs: [{ key: 'topic', label: 'Topic', type: 'text', required: true }, { key: 'kind', label: 'Kind', type: 'select', options: ['films', 'music', 'races', 'custom'], required: true }], requires: ['records.write'], simulated: true, intelligenceCost: cost(1) },
  { ...base, id: 'personal.household.invite', label: 'Invite someone to your household', summary: 'Sends a direct invitation by email or phone.', context: 'household', risk: 'consequential', surfaces: ['direct'], inputs: [{ key: 'contact', label: 'Email or phone', type: 'text', required: true }], requires: ['household.invite'], simulated: true },
];

export const personalRegistry = createRegistry(contracts);

const PERMS: Record<Member['role'], string[]> = {
  owner: ['records.write', 'household.write', 'household.invite', 'billing.manage'],
  adult: ['records.write', 'household.write', 'household.invite'],
  child: ['records.write'],
};

export const roleLabel = (m: Pick<Member, 'role'>) => (m.role === 'owner' ? 'household owner' : m.role === 'child' ? 'child (simulated)' : 'adult');

export function actorFor(m: Member): Actor {
  return {
    id: m.id,
    name: m.name,
    product: 'personal',
    role: m.role,
    roleLabel: roleLabel(m),
    permissions: PERMS[m.role],
    contexts: m.role === 'child' ? ['personal'] : ['personal', 'household'],
  };
}

export const can = (m: Member | undefined, perm: string) => !!m && PERMS[m.role].includes(perm);

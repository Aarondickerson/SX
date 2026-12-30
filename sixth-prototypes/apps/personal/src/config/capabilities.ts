import { createRegistry, type Actor, type CapabilityContract } from '@px/shared-capabilities';
import type { Member } from '../data/types';

/** Personal capability library (governed; P02-D03 foundation records). */
const contracts: CapabilityContract[] = [
  {
    id: 'personal.task.create',
    version: 1,
    product: 'personal',
    label: 'Add a task',
    summary: 'Adds a task to a Hub.',
    context: 'personal',
    risk: 'reversible',
    surfaces: ['direct', 'intelligence'],
    inputs: [
      { key: 'title', label: 'Task', type: 'text', required: true },
      { key: 'hub', label: 'Hub', type: 'text', required: true },
      { key: 'date', label: 'When', type: 'datetime' },
    ],
    requires: ['records.write'],
    idempotent: true,
    intelligenceCost: { units: 1, display: '$0.01' },
  },
  {
    id: 'personal.reminder.create',
    version: 1,
    product: 'personal',
    label: 'Set a reminder',
    summary: 'Adds a reminder that shows in Today.',
    context: 'personal',
    risk: 'reversible',
    surfaces: ['direct', 'intelligence'],
    inputs: [
      { key: 'title', label: 'Reminder', type: 'text', required: true },
      { key: 'date', label: 'When', type: 'datetime', required: true },
    ],
    requires: ['records.write'],
    idempotent: true,
    intelligenceCost: { units: 1, display: '$0.01' },
  },
  {
    id: 'personal.import.schedule',
    version: 1,
    product: 'personal',
    label: 'Import a schedule',
    summary: 'Reads a schedule (for example a trash-collection calendar) and adds the dates as reminders.',
    context: 'household',
    risk: 'consequential',
    confirm: true,
    surfaces: ['intelligence'],
    inputs: [{ key: 'source', label: 'Source', type: 'text', required: true }],
    requires: ['household.write'],
    idempotent: true,
    simulated: true,
    intelligenceCost: { units: 6, display: '$0.06' },
  },
  {
    id: 'personal.follow.create',
    version: 1,
    product: 'personal',
    label: 'Follow a topic',
    summary: 'Watches a topic (for example jazz concerts nearby) and suggests matches.',
    context: 'personal',
    risk: 'reversible',
    surfaces: ['direct', 'intelligence'],
    inputs: [{ key: 'topic', label: 'Topic', type: 'text', required: true }],
    requires: ['records.write'],
    idempotent: true,
    deferred: { reason: 'Follows are built in the Personal phase.', phase: 'PX-01D' },
  },
];

export const personalRegistry = createRegistry(contracts);

const PERMS: Record<Member['role'], string[]> = {
  owner: ['records.write', 'household.write', 'household.invite', 'billing.manage'],
  adult: ['records.write', 'household.write'],
  child: ['records.write'],
};

export function actorFor(m: Member): Actor {
  return {
    id: m.id,
    name: m.name,
    product: 'personal',
    role: m.role,
    roleLabel: m.role === 'owner' ? 'household owner' : m.role,
    permissions: PERMS[m.role],
    contexts: m.role === 'child' ? ['personal'] : ['personal', 'household'],
  };
}

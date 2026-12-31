import { createIntelligenceAdapter } from '@px/intelligence-adapter';
import { createRegistry, type Actor, type CapabilityContract } from '@px/shared-capabilities';

/** Synthetic capabilities for the Lab's live console. Nothing leaves the page. */
const NOTE_CREATE: CapabilityContract = {
  id: 'lab.note.create',
  version: 1,
  product: 'shared',
  label: 'Add a note',
  summary: 'Adds a note to the Lab’s in-memory list.',
  context: 'business',
  risk: 'reversible',
  surfaces: ['direct', 'intelligence'],
  inputs: [{ key: 'title', label: 'Note', type: 'text', required: true }],
  requires: ['notes.edit'],
  idempotent: false,
  intelligenceCost: { units: 1, display: '1 unit' },
};

const NOTES_CLEAR: CapabilityContract = {
  ...NOTE_CREATE,
  id: 'lab.notes.clear',
  label: 'Clear all notes',
  summary: 'Removes every note from the Lab’s in-memory list.',
  risk: 'consequential',
  inputs: [],
};

const notes: string[] = [];

export const LAB_ACTOR: Actor = {
  id: 'lab-reviewer',
  name: 'Lab reviewer',
  product: 'business',
  role: 'owner',
  roleLabel: 'Owner',
  permissions: ['notes.edit'],
  contexts: ['business'],
};

export const LAB_SUGGESTIONS = ['Note: call Oak Lane back', 'Clear all notes', 'Book a flight'];

export const labIntelligence = createIntelligenceAdapter({
  registry: createRegistry([NOTE_CREATE, NOTES_CLEAR]),
  latencyMs: 300,
  scenarios: [
    {
      id: 'note',
      capabilityId: 'lab.note.create',
      match: [['note', 'remind']],
      intent: 'Add a note',
      extract: (text) => ({ title: text.replace(/^(note|remind me to)\s*:?\s*/i, '').trim() }),
      describe: (i) => ({ result: `Adds the note “${String(i.title)}”.` }),
    },
    {
      id: 'clear',
      capabilityId: 'lab.notes.clear',
      match: [['clear', 'delete'], ['note']],
      intent: 'Clear all notes',
      describe: () => ({ result: `Removes all ${notes.length} notes. This can’t be undone.` }),
    },
  ],
  handlers: {
    'lab.note.create': (i) => {
      notes.push(String(i.title));
      return { message: `Note added (${notes.length} in this session).` };
    },
    'lab.notes.clear': () => {
      const n = notes.splice(0).length;
      return { message: `Cleared ${n} notes.` };
    },
  },
});

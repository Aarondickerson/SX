import { buildSeed, type SeedBundle } from './seed';
import type {
  Activity,
  Appointment,
  Association,
  Campaign,
  Contact,
  Note,
  Task,
} from './types';

/**
 * Local persistence layer — a stand-in for the SX API + Postgres.
 *
 * Everything funnels through here so the whole app can be re-pointed at a real
 * backend (Supabase / REST) by swapping this module's read/write bodies for
 * fetch calls, without touching the UI.
 */

// v2: older persisted shapes are discarded rather than trusted (see isDb). A
// partial/stale store from an earlier build used to blank the app because
// selectors call .filter/.map on collections it lacked.
const KEY = 'wfd-connect:db:v2';

export interface Db extends SeedBundle {}

/**
 * Guard against a stale, partial, or corrupt persisted store. Every collection
 * the app reads must be present and an array; otherwise we must not trust the
 * value (a missing collection would crash a selector with no error boundary).
 */
function isDb(value: unknown): value is Db {
  if (!value || typeof value !== 'object') return false;
  const d = value as Record<string, unknown>;
  return (
    Array.isArray(d.contacts) &&
    Array.isArray(d.tasks) &&
    Array.isArray(d.notes) &&
    Array.isArray(d.activities) &&
    Array.isArray(d.appointments) &&
    Array.isArray(d.campaigns)
  );
}

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      // Associations arrived after v2; an older store simply has none yet.
      if (isDb(parsed)) return { ...parsed, associations: Array.isArray(parsed.associations) ? parsed.associations : [] };
    }
  } catch {
    /* fall through to seed */
  }
  // Nothing valid stored (first run, older build, or corrupt) → reseed fresh.
  const seeded = buildSeed();
  save(seeded);
  return seeded;
}

function save(db: Db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* ignore quota errors in demo */
  }
}

let db: Db = load();

type Listener = () => void;
const listeners = new Set<Listener>();
function emit() {
  // useSyncExternalStore only re-renders when the snapshot identity changes,
  // and the mutators below patch collections in place.
  db = { ...db };
  save(db);
  listeners.forEach((l) => l());
}

export const storeApi = {
  subscribe(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  snapshot(): Db {
    return db;
  },
  reset() {
    db = buildSeed();
    emit();
  },

  // --- Contacts ---
  upsertContact(c: Contact) {
    const i = db.contacts.findIndex((x) => x.id === c.id);
    if (i >= 0) db.contacts[i] = c;
    else db.contacts.unshift(c);
    emit();
  },
  patchContact(id: string, patch: Partial<Contact>) {
    const i = db.contacts.findIndex((x) => x.id === id);
    if (i >= 0) {
      db.contacts[i] = { ...db.contacts[i], ...patch };
      emit();
    }
  },

  // --- Tasks ---
  upsertTask(t: Task) {
    const i = db.tasks.findIndex((x) => x.id === t.id);
    if (i >= 0) db.tasks[i] = t;
    else db.tasks.unshift(t);
    emit();
  },
  patchTask(id: string, patch: Partial<Task>) {
    const i = db.tasks.findIndex((x) => x.id === id);
    if (i >= 0) {
      db.tasks[i] = { ...db.tasks[i], ...patch };
      emit();
    }
  },

  // --- Notes / Activities ---
  addNote(n: Note) {
    db.notes.unshift(n);
    emit();
  },
  addActivity(a: Activity) {
    db.activities.unshift(a);
    emit();
  },

  // --- Associations ---
  addAssociation(a: Association) {
    db.associations.unshift(a);
    emit();
  },
  patchAssociation(id: string, patch: Partial<Association>) {
    const i = db.associations.findIndex((x) => x.id === id);
    if (i >= 0) {
      db.associations[i] = { ...db.associations[i], ...patch };
      emit();
    }
  },

  // --- Appointments / Campaigns ---
  upsertAppointment(a: Appointment) {
    const i = db.appointments.findIndex((x) => x.id === a.id);
    if (i >= 0) db.appointments[i] = a;
    else db.appointments.unshift(a);
    emit();
  },
  upsertCampaign(c: Campaign) {
    const i = db.campaigns.findIndex((x) => x.id === c.id);
    if (i >= 0) db.campaigns[i] = c;
    else db.campaigns.unshift(c);
    emit();
  },
};

export type { Contact, Task, Note, Activity, Appointment, Campaign, Association };

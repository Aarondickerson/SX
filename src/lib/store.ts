import { buildSeed, type SeedBundle } from './seed';
import type {
  Activity,
  Appointment,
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

const KEY = 'wfd-connect:db:v1';

export interface Db extends SeedBundle {}

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Db;
  } catch {
    /* fall through to seed */
  }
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

export type { Contact, Task, Note, Activity, Appointment, Campaign };

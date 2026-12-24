import type { Db } from './store';
import { isOverdue } from './format';
import type { Activity, Appointment, Contact, ID, Note, Task } from './types';

export type Scope = ID | 'all' | null;

function inScope(locationId: ID, scope: Scope): boolean {
  if (scope === 'all' || scope == null) return true;
  return locationId === scope;
}

export function scopedContacts(db: Db, scope: Scope): Contact[] {
  return db.contacts.filter((c) => !c.archived && inScope(c.locationId, scope));
}

export function scopedTasks(db: Db, scope: Scope): Task[] {
  return db.tasks.filter((t) => inScope(t.locationId, scope));
}

export function contactById(db: Db, id?: ID): Contact | undefined {
  return db.contacts.find((c) => c.id === id);
}

export function tasksForContact(db: Db, contactId: ID): Task[] {
  return db.tasks
    .filter((t) => t.contactId === contactId)
    .sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt));
}

export function notesForContact(db: Db, contactId: ID): Note[] {
  return db.notes
    .filter((n) => n.contactId === contactId)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

/**
 * A contact's activity for the record timeline. Excludes `note` activities:
 * the local store logs each note as both a Note and a 'Note added' activity,
 * and the timeline already shows the note itself from `notesForContact`.
 */
export function activityForContact(db: Db, contactId: ID): Activity[] {
  return db.activities
    .filter((a) => a.contactId === contactId && a.kind !== 'note')
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

export function appointmentsForContact(db: Db, contactId: ID): Appointment[] {
  return db.appointments
    .filter((a) => a.contactId === contactId)
    .sort((a, b) => +new Date(b.startAt) - +new Date(a.startAt));
}

export interface Kpis {
  scheduleToday: number;
  newInquiries: number;
  newInquiriesRecent: number;
  followUps: number;
  followUpsOverdue: number;
  unconfirmed: number;
}

export function kpis(db: Db, scope: Scope): Kpis {
  const contacts = scopedContacts(db, scope);
  const tasks = scopedTasks(db, scope);
  const appts = db.appointments.filter((a) => inScope(a.locationId, scope));

  const newInquiries = contacts.filter((c) => c.type === 'inquiry' && c.stage === 'new');
  const unconfirmed = appts.filter((a) => a.status === 'pending');

  return {
    scheduleToday: appts.filter(
      (a) => a.status === 'confirmed' || a.status === 'completed',
    ).length,
    newInquiries: newInquiries.length,
    newInquiriesRecent: newInquiries.filter(
      (c) => Date.now() - +new Date(c.createdAt) < 24 * 3600_000,
    ).length,
    followUps:
      tasks.filter((t) => t.status === 'open').length,
    followUpsOverdue: tasks.filter((t) => t.status === 'open' && isOverdue(t.dueAt))
      .length,
    unconfirmed: unconfirmed.length,
  };
}

export interface QueueItem {
  task: Task;
  contact?: Contact;
}

/** Open tasks, overdue first, then by due time. */
export function openTasksInQueueOrder(tasks: Task[]): Task[] {
  return tasks
    .filter((t) => t.status === 'open')
    .sort((a, b) => {
      const ao = isOverdue(a.dueAt) ? 0 : 1;
      const bo = isOverdue(b.dueAt) ? 0 : 1;
      if (ao !== bo) return ao - bo;
      return +new Date(a.dueAt) - +new Date(b.dueAt);
    });
}

export function workQueue(db: Db, scope: Scope): QueueItem[] {
  return openTasksInQueueOrder(scopedTasks(db, scope)).map((task) => ({
    task,
    contact: contactById(db, task.contactId),
  }));
}

/* Bucketing is by the viewer's local calendar day, so "Due today" matches the Today header. */
export type TaskBucket = 'overdue' | 'today' | 'upcoming';

/** Where an open task sits on the Today slide-over (local calendar day). */
export function taskBucket(task: Task, now: Date = new Date()): TaskBucket {
  if (isOverdue(task.dueAt)) return 'overdue';
  const due = new Date(task.dueAt);
  const sameDay =
    due.getFullYear() === now.getFullYear() &&
    due.getMonth() === now.getMonth() &&
    due.getDate() === now.getDate();
  return sameDay ? 'today' : 'upcoming';
}

export interface Exception {
  id: string;
  severity: 'warn' | 'bad';
  title: string;
  detail: string;
}

export function exceptions(db: Db, scope: Scope): Exception[] {
  const out: Exception[] = [];
  const tasks = scopedTasks(db, scope);
  const overdue = tasks.filter((t) => t.status === 'open' && isOverdue(t.dueAt));
  if (overdue.length) {
    out.push({
      id: 'overdue',
      severity: 'bad',
      title: `${overdue.length} overdue follow-up${overdue.length === 1 ? '' : 's'}`,
      detail: 'Assigned tasks past due — needs a call or reassignment.',
    });
  }
  const unconfirmed = db.appointments.filter(
    (a) => a.status === 'pending' && inScope(a.locationId, scope),
  );
  if (unconfirmed.length) {
    out.push({
      id: 'unconfirmed',
      severity: 'warn',
      title: `${unconfirmed.length} unconfirmed visit${unconfirmed.length === 1 ? '' : 's'}`,
      detail: 'Pending requests not yet confirmed in Eaglesoft.',
    });
  }
  const unknownConsent = scopedContacts(db, scope).filter(
    (c) => c.consent === 'unknown',
  );
  if (unknownConsent.length) {
    out.push({
      id: 'consent',
      severity: 'warn',
      title: `${unknownConsent.length} record${unknownConsent.length === 1 ? '' : 's'} with unknown consent`,
      detail: 'Unknown consent is never treated as opt-in before outreach.',
    });
  }
  return out;
}

/** Most recent Eaglesoft sync timestamp in scope (freshness indicator). */
export function latestSync(db: Db, scope: Scope): string | undefined {
  const times = db.contacts
    .filter((c) => c.syncedAt && inScope(c.locationId, scope))
    .map((c) => c.syncedAt!)
    .sort((a, b) => +new Date(b) - +new Date(a));
  return times[0];
}

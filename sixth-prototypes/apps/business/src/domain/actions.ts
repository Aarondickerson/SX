import { at } from '@px/prototype-data';
import { newId } from '@px/prototype-data';
import { activity, appointments, businessStore, customers, inquiries, tasks } from '../data/store';
import type { ActivityKind, Appointment, Customer, DefaultDue, Task, WorkspaceConfig } from '../data/types';

/**
 * Business write operations. Direct controls and Sixth both call these, so a
 * change made either way updates the same connected records (inquiry →
 * person → follow-up → Today → record history). They are synchronous; the UI
 * wraps them in `simulate()` to show saving, failure and retry states.
 */

const first = (name: string) => name.split(' ')[0];

export function log(actor: string, kind: ActivityKind, text: string, customerId?: string) {
  activity.create({ at: new Date().toISOString(), actor, kind, text, customerId });
}

function notify(title: string, body: string, href: string) {
  businessStore.setState((s) => ({
    ...s,
    notifications: [...s.notifications, { id: newId('ntf'), kind: 'update', title, body, href, createdAt: new Date().toISOString(), read: false }],
  }));
}

/** Simulated access request from Sixth: lands in the in-app notifications for workspace admins; nothing is sent. */
export function requestAccess(person: string, roleLabel: string, capabilityLabel: string, request: string): string {
  businessStore.setState((s) => ({
    ...s,
    notifications: [
      ...s.notifications,
      {
        id: newId('ntf'),
        kind: 'attention',
        title: `Access request: ${capabilityLabel}`,
        body: `${person} (${roleLabel}) asked through Sixth: “${request}”. Simulated, in-app only.`,
        href: '/admin/roles',
        createdAt: new Date().toISOString(),
        read: false,
      },
    ],
  }));
  return `Sent to workspace admins in Notifications. They can change roles in Admin → Roles & access. Nothing left this prototype.`;
}

export function dueFrom(pref: DefaultDue): string {
  switch (pref) {
    case 'today_4pm':
      return at(0, 16);
    case 'in_2_days':
      return at(2, 9);
    case 'next_week':
      return at(7, 9);
    default:
      return at(1, 9);
  }
}

/* ─── People ─────────────────────────────────────────────────────────────── */

export function createCustomer(input: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>, actor: string, idempotencyKey?: string): Customer {
  const c = customers.create(input, { idempotencyKey });
  log(actor, 'customer', `Created the record for ${c.name}.`, c.id);
  return c;
}

export function updateCustomer(id: string, patch: Partial<Customer>, actor: string): Customer {
  const c = customers.update(id, patch);
  log(actor, 'customer', `Updated ${c.name}'s details.`, c.id);
  return c;
}

/** Removes the person and their open follow-ups and requests; history entries stay. */
export function deleteCustomer(id: string, actor: string) {
  const c = customers.get(id);
  if (!c) return;
  businessStore.setState((s) => ({
    ...s,
    customers: s.customers.filter((x) => x.id !== id),
    tasks: s.tasks.filter((t) => t.customerId !== id),
    appointments: s.appointments.filter((a) => a.customerId !== id),
    inquiries: s.inquiries.map((i) => (i.customerId === id ? { ...i, customerId: undefined, status: 'new' as const, resolution: undefined } : i)),
  }));
  log(actor, 'customer', `Deleted the record for ${c.name}. Linked inquiries went back to review.`);
}

/* ─── Inquiry review ─────────────────────────────────────────────────────── */

/** Association: links the inquiry to an existing person. Reversible; never a merge. */
export function associateInquiry(inquiryId: string, customerId: string, actor: string) {
  const c = customers.get(customerId);
  const i = inquiries.update(inquiryId, { status: 'linked', customerId, resolution: 'associated', resolvedBy: actor, resolvedAt: new Date().toISOString() });
  log(actor, 'inquiry', `Associated the ${i.source.replace('_', ' ')} inquiry "${i.reason}" with ${c?.name} (not merged).`, customerId);
  return i;
}

export function createFromInquiry(inquiryId: string, person: Pick<Customer, 'name' | 'phone' | 'email'>, actor: string): Customer {
  const c = createCustomer({ ...person, status: 'new', tags: ['New from inquiry'] }, actor, `from-${inquiryId}`);
  const i = inquiries.update(inquiryId, { status: 'linked', customerId: c.id, resolution: 'created', resolvedBy: actor, resolvedAt: new Date().toISOString() });
  log(actor, 'inquiry', `Created ${c.name} from the inquiry "${i.reason}".`, c.id);
  return c;
}

export function unlinkInquiry(inquiryId: string, actor: string) {
  const i = inquiries.get(inquiryId);
  if (!i?.customerId) return;
  const c = customers.get(i.customerId);
  inquiries.update(inquiryId, { status: 'new', customerId: undefined, resolution: undefined, resolvedBy: undefined, resolvedAt: undefined });
  log(actor, 'inquiry', `Unlinked the inquiry "${i.reason}" from ${c?.name}. Both records are unchanged.`, c?.id);
}

export function closeInquiry(inquiryId: string, reason: string, actor: string) {
  const i = inquiries.update(inquiryId, { status: 'closed', closedReason: reason });
  log(actor, 'inquiry', `Closed the inquiry from ${i.name}: ${reason}.`, i.customerId);
}

export function reopenInquiry(inquiryId: string, actor: string) {
  const i = inquiries.update(inquiryId, { status: inquiries.get(inquiryId)?.customerId ? 'linked' : 'new', closedReason: undefined });
  log(actor, 'inquiry', `Reopened the inquiry from ${i.name}.`, i.customerId);
  return i;
}

export function addInquiry(input: { name: string; phone?: string; email?: string; source: 'web_form' | 'phone' | 'referral' | 'walk_in'; reason: string }, actor: string) {
  const i = inquiries.create({ ...input, receivedAt: new Date().toISOString(), status: 'new' });
  log(actor, 'inquiry', `Logged a ${input.source.replace('_', ' ')} inquiry from ${i.name}.`);
  notify('New inquiry', `${i.name} · ${i.reason}`, `/inquiries/${i.id}`);
  return i;
}

/* ─── Follow-ups ─────────────────────────────────────────────────────────── */

export function createTask(input: Omit<Task, 'id' | 'done' | 'createdAt' | 'updatedAt'>, actor: string, idempotencyKey?: string): Task {
  const t = tasks.create({ ...input, done: false }, { idempotencyKey });
  const who = t.customerId ? customers.get(t.customerId)?.name : undefined;
  log(actor, 'task', `Created follow-up "${t.title}"${who ? ` for ${who}` : ''}, owned by ${first(t.owner)}.`, t.customerId);
  return t;
}

export function updateTask(id: string, patch: Partial<Task>, actor: string): Task {
  const t = tasks.update(id, patch);
  log(actor, 'task', `Edited "${t.title}".`, t.customerId);
  return t;
}

export function setTaskDone(id: string, done: boolean, actor: string): Task {
  const t = tasks.update(id, { done, completedAt: done ? new Date().toISOString() : undefined });
  log(actor, 'task', `${done ? 'Completed' : 'Reopened'} "${t.title}".`, t.customerId);
  return t;
}

export function deleteTask(id: string, actor: string) {
  const t = tasks.get(id);
  if (!t) return;
  tasks.remove(id);
  log(actor, 'task', `Deleted "${t.title}".`, t.customerId);
}

/* ─── Scheduling (practice system simulated) ─────────────────────────────── */

export function overlaps(start: string, end: string, ignoreId?: string): Appointment[] {
  const a = new Date(start).getTime();
  const b = new Date(end).getTime();
  return appointments
    .list()
    .filter((x) => x.id !== ignoreId && x.status !== 'cancelled')
    .filter((x) => new Date(x.start).getTime() < b && new Date(x.end).getTime() > a);
}

/** A request is sent to the practice system; it stays "Requested" until the system confirms. */
export function requestVisit(customerId: string, title: string, start: string, minutes: number, actor: string, idempotencyKey?: string): Appointment {
  const end = new Date(new Date(start).getTime() + minutes * 60000).toISOString();
  const a = appointments.create({ customerId, kind: 'visit', title, start, end, status: 'requested', source: 'pms_simulated' }, { idempotencyKey });
  log(actor, 'schedule', `Requested "${title}" with the practice system (simulated). Not booked until it confirms.`, customerId);
  return a;
}

export function confirmVisit(id: string, actor: string): Appointment {
  const a = appointments.update(id, { status: 'confirmed' });
  log(actor, 'schedule', `Practice system confirmed "${a.title}" (simulated).`, a.customerId);
  return a;
}

export function cancelVisit(id: string, actor: string): Appointment {
  const a = appointments.update(id, { status: 'cancelled' });
  log(actor, 'schedule', `Cancelled "${a.title}".`, a.customerId);
  return a;
}

export function addMeeting(title: string, start: string, minutes: number, actor: string): Appointment {
  const end = new Date(new Date(start).getTime() + minutes * 60000).toISOString();
  const a = appointments.create({ kind: 'internal', title, start, end, status: 'confirmed', source: 'sixth' });
  log(actor, 'schedule', `Added internal meeting "${title}".`);
  return a;
}

/* ─── Configuration ──────────────────────────────────────────────────────── */

export function editDraft(update: (c: WorkspaceConfig) => WorkspaceConfig) {
  businessStore.setState((s) => {
    const next = update(structuredClone(s.draft ?? s.config));
    const same = JSON.stringify(next) === JSON.stringify(s.config);
    return { ...s, draft: same ? null : next, previewing: same ? false : s.previewing };
  });
}

export function discardDraft() {
  businessStore.setState((s) => ({ ...s, draft: null, previewing: false }));
}

export function setPreviewing(on: boolean) {
  businessStore.setState((s) => ({ ...s, previewing: on && !!s.draft }));
}

export function commitDraft(changes: string[], actor: string) {
  const s = businessStore.getState();
  if (!s.draft) return;
  const version = (s.versions.at(-1)?.version ?? 0) + 1;
  businessStore.setState((x) => ({
    ...x,
    config: x.draft!,
    draft: null,
    previewing: false,
    versions: [...x.versions, { version, at: new Date().toISOString(), by: actor, changes, config: x.draft! }],
  }));
  log(actor, 'config', `Committed configuration version ${version}: ${changes.join('; ')}.`);
}

/** Reverting creates a new version with the old settings; history is never rewritten. */
export function revertTo(version: number, actor: string) {
  const s = businessStore.getState();
  const target = s.versions.find((v) => v.version === version);
  if (!target) return;
  const next = (s.versions.at(-1)?.version ?? 0) + 1;
  businessStore.setState((x) => ({
    ...x,
    config: structuredClone(target.config),
    draft: null,
    previewing: false,
    versions: [...x.versions, { version: next, at: new Date().toISOString(), by: actor, changes: [`Reverted to version ${version}`], config: structuredClone(target.config) }],
  }));
  log(actor, 'config', `Reverted configuration to version ${version} (saved as version ${next}).`);
}

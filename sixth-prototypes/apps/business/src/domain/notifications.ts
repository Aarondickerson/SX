import type { AppNotification } from '@px/shared-capabilities';
import { bucketOf } from '../components/taskItems';
import type { BusinessState, Customer, Task } from '../data/types';

/**
 * The overdue notice is computed from live tasks, never stored: it lists the
 * viewer's own overdue follow-ups and disappears once they're done. A new set
 * of overdue tasks gets a new id, so it shows as unread again. Its time is
 * when the oldest of them fell due.
 */
export function overdueNotice(tasks: Task[], customers: Customer[], owner: string, read: string[] = []): AppNotification | null {
  const mine = tasks.filter((t) => !t.done && t.owner === owner && bucketOf(t) === 'overdue');
  if (!mine.length) return null;
  const id = `ovd:${mine.map((t) => t.id).sort().join(',')}`;
  const names = [...new Set(mine.map((t) => customers.find((c) => c.id === t.customerId)?.name ?? t.title))];
  return {
    id,
    kind: 'attention',
    title: mine.length === 1 ? '1 follow-up is overdue' : `${mine.length} follow-ups are overdue`,
    body: names.join(' and '),
    href: '/tasks?view=overdue',
    createdAt: mine.map((t) => t.due).sort()[0],
    read: read.includes(id),
  };
}

/** Stored notifications plus the live overdue notice when the workspace has it turned on. */
export function notificationsFor(s: BusinessState, owner: string, notifyOverdue: boolean): AppNotification[] {
  const notice = notifyOverdue ? overdueNotice(s.tasks, s.customers, owner, s.derivedRead) : null;
  // `ntf_1` was a stored overdue notice in earlier seeds; the live notice replaces it.
  const stored = s.notifications.filter((n) => n.id !== 'ntf_1');
  return notice ? [notice, ...stored] : stored;
}

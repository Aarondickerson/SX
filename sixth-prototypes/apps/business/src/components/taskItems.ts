import type { TaskItem } from '@px/design-system';
import { isOverdue, isSameDay } from '@px/prototype-data';
import type { Customer, Task } from '../data/types';
import { fmtDate, fmtTime } from './Page';

export type DueBucket = 'overdue' | 'today' | 'upcoming' | 'done';

export function bucketOf(t: Task): DueBucket {
  if (t.done) return 'done';
  if (isOverdue(t.due)) return 'overdue';
  if (isSameDay(t.due)) return 'today';
  return 'upcoming';
}

export function dueLabel(t: Task): { tone: 'bad' | 'warn' | 'neutral' | 'good'; label: string } {
  switch (bucketOf(t)) {
    case 'done':
      return { tone: 'good', label: 'Done' };
    case 'overdue':
      return { tone: 'bad', label: `Overdue · ${fmtDate.format(new Date(t.due))}` };
    case 'today':
      return { tone: 'warn', label: `Due ${fmtTime.format(new Date(t.due))}` };
    default:
      return { tone: 'neutral', label: `${fmtDate.format(new Date(t.due))}, ${fmtTime.format(new Date(t.due))}` };
  }
}

export function toTaskItem(t: Task, people: Customer[], opts: { showPerson?: boolean } = {}): TaskItem {
  const who = people.find((c) => c.id === t.customerId)?.name;
  return {
    id: t.id,
    title: opts.showPerson !== false && who && !t.title.includes(who) ? `${who} — ${t.title}` : t.title,
    done: t.done,
    status: dueLabel(t),
    meta: `Owner: ${t.owner}`,
  };
}

export const byDue = (a: Task, b: Task) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due);

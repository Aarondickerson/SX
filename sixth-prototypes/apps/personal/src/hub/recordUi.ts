import type { IconName } from '@px/design-system';
import type { LifeRecord, RecordType } from '../data/types';

export const TYPE_LABEL: Record<RecordType, string> = {
  task: 'Task',
  event: 'Event',
  reminder: 'Reminder',
  goal: 'Goal',
  milestone: 'Milestone',
  routine: 'Routine',
  habit: 'Habit',
  journal: 'Journal entry',
  note: 'Note',
  expense: 'Expense',
  bill: 'Bill',
};

export const TYPE_ICON: Record<RecordType, IconName> = {
  task: 'check',
  event: 'calendar',
  reminder: 'bell',
  goal: 'flag',
  milestone: 'flag',
  routine: 'refresh',
  habit: 'sparkle',
  journal: 'journal',
  note: 'edit',
  expense: 'wallet',
  bill: 'inbox',
};

/** Record types with a done state. */
export const CHECKABLE: RecordType[] = ['task', 'reminder', 'milestone', 'habit', 'routine'];

export const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
export const dayTimeFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function whenLabel(r: LifeRecord): string {
  if (!r.date) return 'No date';
  return r.allDay || r.type === 'bill' || r.type === 'expense' || r.type === 'journal' ? dayFmt.format(new Date(r.date)) : dayTimeFmt.format(new Date(r.date));
}

/** ISO → value for <input type="datetime-local"> in local time. */
export function toLocalInput(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function fromLocalInput(v: string): string | undefined {
  if (!v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

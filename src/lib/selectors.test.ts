import { describe, it, expect } from 'vitest';
import { openTasksInQueueOrder, taskBucket } from './selectors';
import type { Task } from './types';

const now = new Date(2026, 11, 23, 10, 0, 0);
const at = (d: Date): Task => ({
  id: d.toISOString(),
  contactId: 'c1',
  locationId: 'loc1',
  title: 't',
  kind: 'call',
  dueAt: d.toISOString(),
  status: 'open',
  createdAt: now.toISOString(),
});

describe('taskBucket', () => {
  it('splits open tasks into overdue, due today and upcoming', () => {
    expect(taskBucket(at(new Date(2000, 0, 1)), now)).toBe('overdue');
    const laterToday = new Date();
    laterToday.setHours(23, 59, 0, 0);
    if (laterToday.getTime() > Date.now()) {
      expect(taskBucket(at(laterToday))).toBe('today');
    }
    expect(taskBucket(at(new Date(Date.now() + 3 * 86_400_000)))).toBe('upcoming');
  });
});

describe('openTasksInQueueOrder', () => {
  it('drops done tasks and puts overdue first, then by due time', () => {
    const overdue = at(new Date(Date.now() - 3_600_000));
    const soon = at(new Date(Date.now() + 3_600_000));
    const later = at(new Date(Date.now() + 7_200_000));
    const done = { ...at(new Date(Date.now() - 7_200_000)), status: 'done' as const };
    expect(openTasksInQueueOrder([later, done, soon, overdue])).toEqual([overdue, soon, later]);
  });
});

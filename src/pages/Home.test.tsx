import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { BrandProvider } from '@/lib/brand';
import type { Contact, Task } from '@/lib/types';

const HOUR = 3600_000;
const iso = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();

function contact(id: string, firstName: string, lastName: string): Contact {
  return {
    id,
    locationId: 'loc1',
    type: 'patient',
    firstName,
    lastName,
    source: 'web_form',
    sourceProvenance: 'reported',
    consent: 'opted_in',
    outcome: null,
    stage: 'new',
    confidence: 0.5,
    createdAt: iso(-48 * HOUR),
    lastActivityAt: iso(-HOUR),
  } as unknown as Contact;
}

function task(id: string, contactId: string, title: string, dueAt: string): Task {
  return { id, contactId, locationId: 'loc1', title, kind: 'call', dueAt, status: 'open', createdAt: iso(-72 * HOUR) };
}

const contacts = [
  contact('c1', 'Jordan', 'Rivera'),
  contact('c2', 'Priya', 'Shah'),
  contact('c3', 'Dana', 'Lowe'),
  contact('c4', 'Alex', 'Chen'),
  contact('c5', 'Sam', 'Park'),
];
const fiveTasks = [
  task('t1', 'c1', 'Confirm appointment', iso(-2 * HOUR)),
  task('t2', 'c2', 'Insurance follow-up', iso(-24 * HOUR)),
  task('t3', 'c3', 'Return call', iso(30 * 60_000)),
  task('t4', 'c4', 'Follow up on quote', iso(72 * HOUR)),
  task('t5', 'c5', 'Confirm visit', iso(96 * HOUR)),
];

const tasksState = {
  tasks: fiveTasks as Task[],
  isLoading: false,
  isError: false,
  isPermissionDenied: false,
  refetch: vi.fn(),
};
const setStatus = vi.fn();

vi.mock('@/lib/useStore', () => ({
  useDb: () => ({ contacts: [], tasks: [], appointments: [], activities: [], notes: [] }),
}));
vi.mock('@/lib/session', () => ({
  useSession: () => ({
    locationId: 'loc1',
    user: { id: 'u1', name: 'Maria Lopez' },
    location: { name: 'Creekside' },
    canAccess: () => true,
  }),
}));
vi.mock('@/lib/data', () => ({
  useTasksData: () => ({ ...tasksState, error: null, source: 'supabase' }),
  useContactsData: () => ({ contacts }),
  useSetTaskStatus: () => ({ setStatus, isPending: false, error: null }),
}));

import Home from './Home';

function renderHome() {
  return render(
    <MemoryRouter>
      <BrandProvider>
        <Home />
      </BrandProvider>
    </MemoryRouter>,
  );
}

const follows = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

beforeEach(() => {
  tasksState.tasks = fiveTasks;
  tasksState.isLoading = false;
  tasksState.isError = false;
  tasksState.isPermissionDenied = false;
  tasksState.refetch = vi.fn();
  setStatus.mockReset();
});

describe('Today (D04-1)', () => {
  it('puts Sixth’s answer first, then KPI cards, the work queue and the Tasks row', () => {
    renderHome();
    const sixth = screen.getByRole('region', { name: 'Sixth briefing' });
    const kpis = screen.getByRole('region', { name: 'Today at a glance' });
    const queue = screen.getByRole('heading', { name: 'Your work queue' });
    const tasks = screen.getByRole('heading', { name: 'Tasks' });
    expect(follows(sixth, kpis)).toBe(true);
    expect(follows(kpis, queue)).toBe(true);
    expect(follows(queue, tasks)).toBe(true);
    expect(within(sixth).getByText('Sixth')).toBeInTheDocument();
    expect(within(sixth).getByText('AI assistant')).toBeInTheDocument();
  });

  it('collapses the task list: the queue shows the top three, the Tasks row counts all', () => {
    renderHome();
    const queue = screen.getByRole('list', { name: 'Your work queue' });
    expect(within(queue).getAllByRole('listitem')).toHaveLength(3);
    const tasksRow = screen.getByRole('heading', { name: 'Tasks' }).parentElement!;
    expect(within(tasksRow).getByText('5 open')).toBeInTheDocument();
    expect(within(tasksRow).getByText('2 overdue')).toBeInTheDocument();
    expect(within(tasksRow).getByRole('button', { name: 'View all tasks' })).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('“View all tasks” opens the slide-over listing every open task', async () => {
    const user = userEvent.setup();
    renderHome();
    await user.click(screen.getByRole('button', { name: 'View all tasks' }));
    const dialog = screen.getByRole('dialog', { name: 'All tasks' });
    const list = within(dialog).getByRole('list', { name: 'All open tasks' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(5);
    expect(within(dialog).getByText(/Overdue · Confirm appointment/)).toHaveClass('text-bad-text');
    await user.click(within(dialog).getByRole('radio', { name: /^Overdue/ }));
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(2);
  });

  it('moves focus through the queue with the arrow keys (roving tabindex)', async () => {
    const user = userEvent.setup();
    renderHome();
    const rows = within(screen.getByRole('list', { name: 'Your work queue' })).getAllByRole('listitem');
    const first = within(rows[0]).getAllByRole('button')[0];
    const second = within(rows[1]).getAllByRole('button')[0];
    expect(first).toHaveAttribute('tabindex', '0');
    expect(second).toHaveAttribute('tabindex', '-1');
    first.focus();
    await user.keyboard('{ArrowDown}');
    expect(second).toHaveFocus();
  });

  it('shows the caught-up state in the queue and the slide-over when there are no tasks', async () => {
    tasksState.tasks = [];
    const user = userEvent.setup();
    renderHome();
    expect(screen.getByText('You’re all caught up.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'View all tasks' }));
    const dialog = screen.getByRole('dialog', { name: 'All tasks' });
    expect(within(dialog).getByRole('heading', { name: 'You’re all caught up.' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows loading states for Sixth, the KPIs and the queue', () => {
    tasksState.isLoading = true;
    renderHome();
    expect(screen.getByText('Sixth is thinking')).toBeInTheDocument();
    expect(screen.getByText('Loading your queue')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Your work queue' })).not.toBeInTheDocument();
  });

  it('keeps Today usable when the queue fails to load, with a retry', async () => {
    tasksState.isError = true;
    const user = userEvent.setup();
    renderHome();
    expect(screen.getByText(/Couldn’t reach Sixth just now/)).toBeInTheDocument();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Couldn’t load your queue.');
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(tasksState.refetch).toHaveBeenCalled();
    expect(screen.getByRole('region', { name: 'Today at a glance' })).toBeInTheDocument();
  });

  it('never shows a task as done before the server confirms', async () => {
    let resolve!: () => void;
    setStatus.mockReturnValue(new Promise<void>((r) => (resolve = r)));
    const user = userEvent.setup();
    renderHome();
    await user.click(screen.getByRole('button', { name: 'View all tasks' }));
    const dialog = screen.getByRole('dialog', { name: 'All tasks' });
    await user.click(within(dialog).getByRole('checkbox', { name: /Jordan Rivera/ }));
    expect(setStatus).toHaveBeenCalledWith(fiveTasks[0], true);
    expect(within(dialog).getAllByText('Saving…').length).toBeGreaterThan(0);
    expect(within(dialog).queryByText(/Marked done/)).not.toBeInTheDocument();
    resolve();
    await waitFor(() =>
      expect(within(dialog).getByRole('status')).toHaveTextContent('Marked done · Jordan Rivera'),
    );
  });

  it('keeps the task and offers a retry when the write fails', async () => {
    setStatus.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(undefined);
    const user = userEvent.setup();
    renderHome();
    await user.click(screen.getByRole('button', { name: 'View all tasks' }));
    const dialog = screen.getByRole('dialog', { name: 'All tasks' });
    await user.click(within(dialog).getByRole('checkbox', { name: /Jordan Rivera/ }));
    expect(await within(dialog).findByText('Couldn’t mark that task done — nothing changed.')).toBeInTheDocument();
    expect(within(dialog).getByRole('checkbox', { name: /Jordan Rivera/ })).toBeEnabled();
    await user.click(within(dialog).getByRole('button', { name: 'Retry' }));
    expect(setStatus).toHaveBeenCalledTimes(2);
    expect(await within(dialog).findByText('Marked done · Jordan Rivera')).toBeInTheDocument();
  });
});

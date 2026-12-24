import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BackendError, PermissionError } from '@/lib/backend';
import type { Contact, Task } from '@/lib/types';

const HOUR = 3600_000;
const iso = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();

const setStatus = vi.fn();
vi.mock('@/lib/data', () => ({
  useSetTaskStatus: () => ({ setStatus, isPending: false, error: null }),
}));

import { FollowUpsList } from './FollowUpsList';

const jordan = { id: 'c1', firstName: 'Jordan', lastName: 'Rivera' } as unknown as Contact;

function task(id: string, title: string, dueAt: string, status: Task['status'] = 'open'): Task {
  return { id, contactId: 'c1', locationId: 'loc1', title, kind: 'followup', dueAt, status, createdAt: iso(-72 * HOUR) };
}

const overdue = task('t1', 'Insurance estimate callback', iso(-26 * HOUR));
const upcoming = task('t2', 'Post-op check-in', iso(72 * HOUR));

function renderList(props: Partial<Parameters<typeof FollowUpsList>[0]> = {}) {
  const onRetryLoad = vi.fn();
  render(
    <FollowUpsList
      tasks={[upcoming, overdue]}
      contactFor={(id) => (id === 'c1' ? jordan : undefined)}
      isLoading={false}
      isError={false}
      isPermissionDenied={false}
      onRetryLoad={onRetryLoad}
      {...props}
    />,
  );
  return { onRetryLoad };
}

beforeEach(() => {
  setStatus.mockReset();
});

describe('FollowUpsList (SIXTH-644)', () => {
  it('lists open follow-ups overdue first, with severity in text', () => {
    renderList();
    const rows = within(screen.getByRole('list', { name: 'Open follow-ups' })).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Insurance estimate callback');
    const severity = within(rows[0]).getByText(/^Overdue · due /);
    expect(severity).toHaveClass('text-bad-text', 'font-semibold');
    expect(within(rows[1]).getByText(/^Scheduled · /)).toHaveClass('text-good-text');
    expect(screen.getByText('1 overdue')).toBeInTheDocument();
  });

  it('shows the caught-up empty state when nothing is open', () => {
    renderList({ tasks: [task('t3', 'Done already', iso(-HOUR), 'done')] });
    expect(screen.getByText('No open follow-ups.')).toBeInTheDocument();
    expect(screen.getByText('You’re all caught up.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows three skeleton rows while loading, keeping the heading', () => {
    renderList({ isLoading: true });
    expect(screen.getByRole('heading', { name: 'Open follow-ups' })).toBeInTheDocument();
    expect(screen.getAllByTestId('followup-skeleton')).toHaveLength(3);
    expect(screen.getByText('Loading follow-ups')).toBeInTheDocument();
  });

  it('scopes a load error to the list and retries', async () => {
    const { onRetryLoad } = renderList({ isError: true });
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load follow-ups');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetryLoad).toHaveBeenCalled();
  });

  it('shows the permission state when the server refuses the read', () => {
    renderList({ isPermissionDenied: true, isError: true });
    expect(screen.getByRole('alert')).toHaveTextContent('You don’t have access to follow-ups');
  });

  it('keeps a row open as "Saving…" until the server confirms, then announces it', async () => {
    let resolve!: () => void;
    setStatus.mockReturnValue(new Promise<void>((r) => (resolve = r)));
    renderList();
    const box = screen.getByRole('checkbox', { name: /Mark done: Insurance estimate callback/ });
    await userEvent.click(box);
    expect(box).toBeDisabled();
    expect(box).toHaveAttribute('aria-checked', 'false');
    expect(within(box.closest('li')!).getByText('Saving…')).toBeInTheDocument();
    expect(screen.queryByText(/Marked done/)).not.toBeInTheDocument();
    resolve();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Marked done · Jordan Rivera'));
    expect(setStatus).toHaveBeenCalledWith(overdue, true);
  });

  it('keeps the row and offers a retry with the same task when the write fails', async () => {
    setStatus.mockRejectedValueOnce(new BackendError('boom')).mockResolvedValueOnce(undefined);
    renderList();
    await userEvent.click(screen.getByRole('checkbox', { name: /Mark done: Insurance estimate callback/ }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Couldn’t mark that done — nothing changed.'));
    expect(screen.getByText('Insurance estimate callback')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Marked done'));
    expect(setStatus).toHaveBeenLastCalledWith(overdue, true);
  });

  it('reports a server permission refusal on the write', async () => {
    setStatus.mockRejectedValueOnce(new PermissionError('denied'));
    renderList();
    await userEvent.click(screen.getByRole('checkbox', { name: /Mark done: Insurance estimate callback/ }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('needs access'));
  });

  it('moves focus between rows with the arrow keys', async () => {
    renderList();
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes[0]).toHaveAttribute('tabindex', '0');
    expect(boxes[1]).toHaveAttribute('tabindex', '-1');
    boxes[0].focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(boxes[1]).toHaveFocus();
  });
});

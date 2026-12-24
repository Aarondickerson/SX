import { useMemo } from 'react';
import { Drawer } from '@/components/ui/overlay';
import { Button, Segmented, Skeleton, StatusDot } from '@/components/ui/primitives';
import { EmptyState } from '@/components/ui/states';
import { WriteStatus } from '@/components/ui/WriteStatus';
import { Icon } from '@/components/icons';
import { fullName, relTime, timeLabel } from '@/lib/format';
import { taskBucket, type TaskBucket } from '@/lib/selectors';
import type { WriteState } from '@/lib/writeState';
import type { Contact, ID, Task } from '@/lib/types';
import { useRovingList } from './rovingList';

export type TaskFilter = 'all' | TaskBucket;

const BUCKET_META: Record<
  TaskBucket,
  { label: string; text: string; dot: 'red' | 'amber' | 'green' }
> = {
  overdue: { label: 'Overdue', text: 'text-bad-text', dot: 'red' },
  today: { label: 'Due today', text: 'text-warn-text', dot: 'amber' },
  upcoming: { label: 'Upcoming', text: 'text-good-text', dot: 'green' },
};

const FILTER_EMPTY: Record<TaskFilter, string> = {
  all: 'No open tasks.',
  overdue: 'Nothing overdue.',
  today: 'Nothing else due today.',
  upcoming: 'Nothing upcoming.',
};

function dueCopy(task: Task, bucket: TaskBucket): string {
  if (bucket === 'today') return `due ${timeLabel(task.dueAt)}`;
  return relTime(task.dueAt);
}

/**
 * Today's task slide-over (D04-1): every open task in scope, segmented by
 * urgency, on the shared React Aria Drawer (focus trap, Esc returns focus to
 * the trigger). Completing a task is a server write: the row stays in place
 * as "Saving…" until the write resolves, and nothing reads as done before it.
 */
export function TaskSlideOver({
  open,
  onClose,
  filter,
  onFilterChange,
  tasks,
  contactFor,
  isLoading,
  isError,
  isPermissionDenied,
  onRetryLoad,
  settlingIds,
  writeState,
  onComplete,
  onRetryWrite,
  onOpenTasksPage,
}: {
  open: boolean;
  onClose: () => void;
  filter: TaskFilter;
  onFilterChange: (f: TaskFilter) => void;
  /** Open tasks in queue order, plus any task whose write is still settling. */
  tasks: Task[];
  contactFor: (id: ID) => Contact | undefined;
  isLoading: boolean;
  isError: boolean;
  isPermissionDenied: boolean;
  onRetryLoad: () => void;
  settlingIds: ReadonlySet<ID>;
  writeState: WriteState;
  onComplete: (task: Task) => void;
  onRetryWrite: () => void;
  onOpenTasksPage: () => void;
}) {
  const withBucket = useMemo(
    () => tasks.map((task) => ({ task, bucket: taskBucket(task) })),
    [tasks],
  );
  const counts = useMemo(() => {
    const c: Record<TaskFilter, number> = { all: withBucket.length, overdue: 0, today: 0, upcoming: 0 };
    for (const { bucket } of withBucket) c[bucket] += 1;
    return c;
  }, [withBucket]);
  const visible = filter === 'all' ? withBucket : withBucket.filter((t) => t.bucket === filter);
  const roving = useRovingList(visible.length);

  const ready = !isLoading && !isError && !isPermissionDenied;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      label="All tasks"
      title={
        <div>
          <h2 className="font-display text-lg font-bold text-ink-pri">All tasks</h2>
          <p className="text-xs text-ink-sec">
            {ready ? `${counts.all} open · ${counts.overdue} overdue` : 'Open tasks for this location'}
          </p>
        </div>
      }
      footer={
        <div className="flex flex-col gap-3">
          <WriteStatus
            state={writeState}
            action={
              writeState.status === 'error' ? (
                <Button size="sm" variant="secondary" leading={<Icon.refresh size={14} />} onClick={onRetryWrite}>
                  Retry
                </Button>
              ) : undefined
            }
          />
          <Button block variant="secondary" trailing={<Icon.arrow size={16} />} onClick={onOpenTasksPage}>
            Open Tasks &amp; activity
          </Button>
        </div>
      }
    >
      {isLoading && (
        <div className="flex flex-col gap-3 px-5 py-4">
          <span className="sr-only" role="status">
            Loading tasks
          </span>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      )}

      {!isLoading && isPermissionDenied && (
        <div className="flex items-start gap-2 px-5 py-6 text-sm text-ink-sec" role="alert">
          <Icon.lock size={16} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            You don’t have access to tasks here. Access is enforced on the server — ask a workspace
            admin if you need it.
          </span>
        </div>
      )}

      {!isLoading && !isPermissionDenied && isError && (
        <div className="flex items-center gap-3 px-5 py-6 text-sm" role="alert">
          <Icon.cloudOff size={16} className="shrink-0 text-ink-sec" aria-hidden />
          <span className="flex-1 text-ink-pri">Couldn’t load your tasks. Nothing was changed.</span>
          <Button size="sm" variant="secondary" leading={<Icon.refresh size={14} />} onClick={onRetryLoad}>
            Retry
          </Button>
        </div>
      )}

      {ready && counts.all === 0 && (
        <div className="p-5">
          <EmptyState title="You’re all caught up." body="No open tasks for this location. Nice." />
        </div>
      )}

      {ready && counts.all > 0 && (
        <>
          <div className="px-5 pt-4">
            <Segmented<TaskFilter>
              label="Filter tasks"
              value={filter}
              onChange={onFilterChange}
              options={(['all', 'overdue', 'today', 'upcoming'] as const).map((f) => ({
                value: f,
                label: `${f === 'all' ? 'All' : BUCKET_META[f].label} ${counts[f]}`,
              }))}
            />
          </div>
          {visible.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-sec">{FILTER_EMPTY[filter]}</p>
          ) : (
            <ul
              aria-label={filter === 'all' ? 'All open tasks' : `${BUCKET_META[filter].label} tasks`}
              className="mt-3 divide-y divide-line border-t border-line"
              onKeyDown={roving.onKeyDown}
            >
              {visible.map(({ task, bucket }, i) => {
                const contact = contactFor(task.contactId);
                const name = contact ? fullName(contact) : task.title;
                const meta = BUCKET_META[bucket];
                const settling = settlingIds.has(task.id);
                return (
                  <li key={task.id} className="flex items-start gap-3 px-5 py-3.5" aria-busy={settling || undefined}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={false}
                      aria-label={`Mark done: ${name} — ${task.title}`}
                      disabled={settling}
                      onClick={() => onComplete(task)}
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-line text-transparent transition-colors hover:border-accent disabled:cursor-wait disabled:opacity-60"
                      {...roving.itemProps(i)}
                    >
                      <Icon.check size={14} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-ink-pri">{name}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs">
                        <StatusDot tone={meta.dot} size={6} />
                        <span className={`truncate font-medium ${meta.text}`}>
                          {meta.label} · {contact ? `${task.title} · ` : ''}
                          {dueCopy(task, bucket)}
                        </span>
                      </div>
                      {settling && <div className="mt-1 text-xs text-ink-sec">Saving…</div>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </Drawer>
  );
}

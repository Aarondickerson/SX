import { useCallback, useMemo, useReducer, useRef, useState } from 'react';
import { Badge, Button, Card, Skeleton, StatusDot } from '@/components/ui/primitives';
import { WriteStatus } from '@/components/ui/WriteStatus';
import { useRovingList } from '@/components/today/rovingList';
import { Icon } from '@/components/icons';
import { PermissionError } from '@/lib/backend';
import { useSetTaskStatus } from '@/lib/data';
import { fullName, relTime, timeLabel } from '@/lib/format';
import { openTasksInQueueOrder, taskBucket, type TaskBucket } from '@/lib/selectors';
import { IDLE, writeReducer } from '@/lib/writeState';
import type { Contact, ID, Task } from '@/lib/types';
import { cn } from '@/lib/cn';

/* Severity is dot + AA-safe text + weight (D04-3), never hue alone. */
const SEVERITY: Record<TaskBucket, { label: string; text: string; dot: 'red' | 'amber' | 'green' }> = {
  overdue: { label: 'Overdue', text: 'font-semibold text-bad-text', dot: 'red' },
  today: { label: 'Due today', text: 'font-medium text-warn-text', dot: 'amber' },
  upcoming: { label: 'Scheduled', text: 'text-good-text', dot: 'green' },
};

function dueCopy(task: Task, bucket: TaskBucket): string {
  if (bucket === 'today') return `due ${timeLabel(task.dueAt)}`;
  return bucket === 'overdue' ? `due ${relTime(task.dueAt)}` : relTime(task.dueAt);
}

/**
 * Follow-ups list (D04-3, SIXTH-644). Each row is a checkbox + title + meta
 * line. Loading, error and permission states are scoped to the list so the
 * surrounding page stays usable. Completing a row is a server write: the row
 * stays listed as "Saving…" in its open state until the server confirms, and
 * only then is "Marked done" announced.
 */
export function FollowUpsList({
  tasks,
  contactFor,
  isLoading,
  isError,
  isPermissionDenied,
  onRetryLoad,
  onOpenContact,
}: {
  /** Every task in scope; open ones are listed, done ones are counted. */
  tasks: Task[];
  contactFor: (id: ID) => Contact | undefined;
  isLoading: boolean;
  isError: boolean;
  isPermissionDenied: boolean;
  onRetryLoad: () => void;
  onOpenContact?: (contact: Contact) => void;
}) {
  const { setStatus } = useSetTaskStatus({ optimistic: false });
  const [writeState, dispatch] = useReducer(writeReducer, IDLE);
  // Snapshot of each row whose write is in flight, so an optimistic cache flip
  // can't make it read as done before the server answers.
  const [settling, setSettling] = useState<ReadonlyMap<ID, Task>>(new Map());
  const lastWrite = useRef<Task | null>(null);

  const runComplete = useCallback(
    async (task: Task) => {
      lastWrite.current = task;
      setSettling((s) => new Map(s).set(task.id, task));
      const c = contactFor(task.contactId);
      try {
        await setStatus(task, true);
        dispatch({ type: 'succeed', message: `Marked done · ${c ? `${fullName(c)} — ` : ''}${task.title}` });
      } catch (err) {
        if (err instanceof PermissionError) {
          dispatch({ type: 'deny', message: 'Completing follow-ups needs access — enforced on the server.' });
        } else if (err instanceof TypeError) {
          dispatch({ type: 'networkLost', message: 'That may not have completed — checking before you retry.' });
          onRetryLoad();
        } else {
          dispatch({ type: 'fail', message: 'Couldn’t mark that done — nothing changed.' });
        }
      } finally {
        setSettling((s) => {
          const next = new Map(s);
          next.delete(task.id);
          return next;
        });
      }
    },
    [contactFor, setStatus, onRetryLoad],
  );

  const complete = (task: Task) => {
    dispatch({ type: 'submit' });
    dispatch({ type: 'valid' });
    void runComplete(task);
  };

  const retryWrite = () => {
    if (!lastWrite.current) return;
    dispatch({ type: 'retry' });
    void runComplete(lastWrite.current);
  };

  const rows = useMemo(() => {
    const open = tasks
      .filter((t) => t.status === 'open' && !settling.has(t.id))
      .concat([...settling.values()]);
    return openTasksInQueueOrder(open).map((task) => ({ task, bucket: taskBucket(task) }));
  }, [tasks, settling]);
  const overdue = rows.filter((r) => r.bucket === 'overdue').length;
  const roving = useRovingList(rows.length);
  const ready = !isLoading && !isError && !isPermissionDenied;

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3">
        <h2 id="followups-heading" className="font-display font-bold text-ink-pri">
          Open follow-ups
        </h2>
        {ready && <Badge tone="neutral">{rows.length}</Badge>}
        {ready && overdue > 0 && (
          <span className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-bad-text">
            <StatusDot tone="red" size={6} />
            {overdue} overdue
          </span>
        )}
      </div>

      <div className="border-t border-line">
        {isLoading && (
          <div className="flex flex-col divide-y divide-line" aria-busy="true">
            <span className="sr-only" role="status">
              Loading follow-ups
            </span>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3 px-5 py-3.5" data-testid="followup-skeleton">
                <Skeleton className="mt-0.5 h-5 w-5 rounded-md" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="mt-2 h-3 w-3/5" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && isPermissionDenied && (
          <div className="flex items-start gap-2 px-5 py-6 text-sm text-ink-sec" role="alert">
            <Icon.lock size={16} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              You don’t have access to follow-ups here. Access is enforced on the server — ask a
              workspace admin if you need it.
            </span>
          </div>
        )}

        {!isLoading && !isPermissionDenied && isError && (
          <div className="flex items-center gap-3 px-5 py-6 text-sm" role="alert">
            <Icon.cloudOff size={16} className="shrink-0 text-bad-text" aria-hidden />
            <span className="flex-1 text-ink-pri">Couldn’t load follow-ups. Nothing was changed.</span>
            <Button size="sm" variant="secondary" leading={<Icon.refresh size={14} />} onClick={onRetryLoad}>
              Retry
            </Button>
          </div>
        )}

        {ready && rows.length === 0 && (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-elev text-ink-sec">
              <Icon.check size={22} />
            </div>
            <p className="font-display text-base font-bold text-ink-pri">No open follow-ups.</p>
            <p className="mt-1 text-sm text-ink-sec">You’re all caught up.</p>
          </div>
        )}

        {ready && rows.length > 0 && (
          <ul aria-labelledby="followups-heading" className="divide-y divide-line" onKeyDown={roving.onKeyDown}>
            {rows.map(({ task, bucket }, i) => {
              const contact = contactFor(task.contactId);
              const sev = SEVERITY[bucket];
              const busy = settling.has(task.id);
              return (
                <li key={task.id} className="flex items-start gap-3 px-5 py-3.5" aria-busy={busy || undefined}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={false}
                    aria-label={`Mark done: ${task.title}${contact ? ` — ${fullName(contact)}` : ''}`}
                    disabled={busy}
                    onClick={() => complete(task)}
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-line text-transparent transition-colors hover:border-accent disabled:cursor-wait disabled:opacity-60"
                    {...roving.itemProps(i)}
                  >
                    <Icon.check size={14} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink-pri">{task.title}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs">
                      <StatusDot tone={sev.dot} size={6} />
                      <span className={cn('truncate', sev.text)}>
                        {sev.label} · {dueCopy(task, bucket)}
                      </span>
                      {contact && (
                        <>
                          <span className="text-ink-ter" aria-hidden>
                            ·
                          </span>
                          {onOpenContact ? (
                            <button
                              type="button"
                              className="truncate text-ink-sec hover:underline"
                              onClick={() => onOpenContact(contact)}
                            >
                              {fullName(contact)}
                            </button>
                          ) : (
                            <span className="truncate text-ink-sec">{fullName(contact)}</span>
                          )}
                        </>
                      )}
                    </div>
                    {busy && <div className="mt-1 text-xs text-ink-sec">Saving…</div>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <WriteStatus
        className="border-t border-line px-5 py-3"
        state={writeState}
        action={
          writeState.status === 'error' ? (
            <Button size="sm" variant="secondary" leading={<Icon.refresh size={14} />} onClick={retryWrite}>
              Retry
            </Button>
          ) : undefined
        }
      />
    </Card>
  );
}

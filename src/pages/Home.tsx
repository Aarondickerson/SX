import { useCallback, useMemo, useReducer, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page } from '@/components/PageHeader';
import { Avatar, Badge, Button, Card, Skeleton, StatusDot } from '@/components/ui/primitives';
import { SixthAnswer } from '@/components/sixth/SixthAnswer';
import { TaskSlideOver, type TaskFilter } from '@/components/today/TaskSlideOver';
import { useRovingList } from '@/components/today/rovingList';
import type { SixthSource } from '@/lib/sixth/sources';
import { Icon } from '@/components/icons';
import { useDb } from '@/lib/useStore';
import { useSession } from '@/lib/session';
import { useContactsData, useSetTaskStatus, useTasksData } from '@/lib/data';
import { PermissionError } from '@/lib/backend';
import { exceptions, kpis, latestSync, openTasksInQueueOrder } from '@/lib/selectors';
import { fullName, greeting, initials, isOverdue, relTime, todayLabel } from '@/lib/format';
import { IDLE, writeReducer } from '@/lib/writeState';
import type { ID, Task, TaskKind } from '@/lib/types';
import { cn } from '@/lib/cn';

const kindAction: Record<TaskKind, string> = {
  call: 'Call',
  message: 'Message',
  confirm: 'Confirm',
  followup: 'Open',
  review: 'Review',
};

/** Rows shown in the Today work queue; the rest live in the task slide-over. */
const QUEUE_SIZE = 3;

export default function Home() {
  const db = useDb();
  const { locationId, user, location } = useSession();
  const nav = useNavigate();

  const tasksQ = useTasksData(locationId);
  const { contacts } = useContactsData(locationId);
  const contactById = useMemo(() => new Map(contacts.map((c) => [c.id, c])), [contacts]);
  const contactFor = useCallback((id: ID) => contactById.get(id), [contactById]);

  const openTasks = useMemo(() => openTasksInQueueOrder(tasksQ.tasks), [tasksQ.tasks]);
  const overdueCount = openTasks.filter((t) => isOverdue(t.dueAt)).length;
  const k = { ...kpis(db, locationId), followUps: openTasks.length, followUpsOverdue: overdueCount };
  const queue = openTasks.slice(0, QUEUE_SIZE).map((task) => ({ task, contact: contactFor(task.contactId) }));
  const exc = exceptions(db, locationId);
  const sync = latestSync(db, locationId);
  const tasksReady = !tasksQ.isLoading && !tasksQ.isError && !tasksQ.isPermissionDenied;

  // Task slide-over + its server write (mark done). A task being written stays
  // listed as "Saving…" until the server answers; success is never assumed.
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [settling, setSettling] = useState<ReadonlySet<ID>>(new Set());
  const [writeState, dispatch] = useReducer(writeReducer, IDLE);
  const lastWrite = useRef<Task | null>(null);
  const { setStatus } = useSetTaskStatus();

  const runComplete = useCallback(
    async (task: Task) => {
      lastWrite.current = task;
      setSettling((s) => new Set(s).add(task.id));
      const c = contactFor(task.contactId);
      try {
        await setStatus(task, true);
        dispatch({ type: 'succeed', message: `Marked done · ${c ? fullName(c) : task.title}` });
      } catch (err) {
        if (err instanceof PermissionError) {
          dispatch({ type: 'deny', message: 'Completing tasks needs access — enforced on the server.' });
        } else if (err instanceof TypeError) {
          dispatch({
            type: 'networkLost',
            message: 'That may not have completed — Sixth is checking before you retry.',
          });
          tasksQ.refetch();
        } else {
          dispatch({ type: 'fail', message: 'Couldn’t mark that task done — nothing changed.' });
        }
      } finally {
        setSettling((s) => {
          const next = new Set(s);
          next.delete(task.id);
          return next;
        });
      }
    },
    [contactFor, setStatus, tasksQ],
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

  const slideOverTasks = useMemo(() => {
    const ids = new Set(openTasks.map((t) => t.id));
    const stillSettling = tasksQ.tasks.filter((t) => settling.has(t.id) && !ids.has(t.id));
    return [...openTasks, ...stillSettling];
  }, [openTasks, tasksQ.tasks, settling]);

  const openTasksDrawer = (f: TaskFilter) => {
    setFilter(f);
    if (writeState.status === 'success') dispatch({ type: 'reset' });
    setDrawerOpen(true);
  };

  // Grounding evidence for the Sixth answer — revealed only on demand via
  // "View sources" and gated by server-enforced module access.
  const groundingSources: SixthSource[] = queue.slice(0, 4).map(({ task, contact }) => ({
    id: task.id,
    label: contact ? `${contact.firstName} ${contact.lastName} — ${task.title}` : task.title,
    kind: 'task',
    freshness: isOverdue(task.dueAt) ? 'overdue' : `due ${relTime(task.dueAt)}`,
  }));

  const firstName = user?.name.split(' ')[0] ?? 'there';
  const scopeLabel = locationId === 'all' ? 'All locations' : location?.name ?? '';

  const cards = [
    { label: 'Today’s schedule', value: k.scheduleToday, foot: 'Eaglesoft', tone: 'green' as const },
    { label: 'New inquiries', value: k.newInquiries, foot: `${k.newInquiriesRecent} new today`, tone: 'accent' as const },
    { label: 'Open follow-ups', value: k.followUps, foot: `${k.followUpsOverdue} overdue`, tone: k.followUpsOverdue ? ('amber' as const) : ('green' as const) },
    { label: 'Unconfirmed visits', value: k.unconfirmed, foot: 'needs confirmation', tone: 'amber' as const },
  ];
  const taskCards = new Set(['Open follow-ups']);
  const attention = k.followUpsOverdue + k.unconfirmed;
  const attentionLabel = `${attention} ${attention === 1 ? 'item needs' : 'items need'} attention`;

  const roving = useRovingList(queue.length);

  return (
    <Page>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-bold tracking-tight text-ink-pri">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-ink-sec">
            {tasksReady ? `${attentionLabel} · ` : ''}
            {todayLabel()}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink-pri">
          <Icon.pin size={16} className="text-ink-sec" />
          {scopeLabel}
        </div>
      </div>

      {/* 1 · Sixth's answer comes first (D04-1, W07C order). */}
      <section aria-label="Sixth briefing" className="mb-5">
        <SixthAnswer
          status={
            tasksQ.isLoading
              ? 'loading'
              : tasksQ.isPermissionDenied
                ? 'permission-denied'
                : tasksQ.isError
                  ? 'error'
                  : 'complete'
          }
          onRetry={tasksQ.refetch}
          actions={[
            {
              label: 'Review what needs attention',
              onClick: () => openTasksDrawer(overdueCount ? 'overdue' : 'all'),
              primary: true,
            },
          ]}
          limitation={
            sync
              ? undefined
              : 'Eaglesoft sync status is unavailable, so some counts may be out of date.'
          }
          sources={{ module: 'patients', candidates: groundingSources }}
        >
          {attentionLabel}: {k.followUpsOverdue} overdue follow-up
          {k.followUpsOverdue === 1 ? '' : 's'}, {k.unconfirmed} unconfirmed visit
          {k.unconfirmed === 1 ? '' : 's'}.{' '}
          {sync ? `Eaglesoft synced ${relTime(sync)}.` : ''}
        </SixthAnswer>
      </section>

      {/* 2 · KPI cards: a number, a dot and a caption — colour is never the only signal. */}
      <section aria-label="Today at a glance" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => {
          const pending = taskCards.has(c.label) && !tasksReady;
          return (
            <Card key={c.label} className="p-4">
              <div className="text-sm text-ink-sec">{c.label}</div>
              {pending ? (
                <Skeleton className="mt-2 h-9 w-14" />
              ) : (
                <div className="mt-1 font-display text-4xl font-bold text-ink-pri">{c.value}</div>
              )}
              <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-sec">
                <StatusDot tone={c.tone} size={6} />
                {pending ? '—' : c.foot}
              </div>
            </Card>
          );
        })}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="flex flex-col gap-4">
          {/* 3 · Work queue: the few tasks that need action now. */}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 id="work-queue-heading" className="font-display text-lg font-bold text-ink-pri">
                Your work queue
              </h2>
            </div>
            <div className="border-t border-line">
              {tasksQ.isLoading && (
                <div className="flex flex-col gap-3 px-5 py-4">
                  <span className="sr-only" role="status">
                    Loading your queue
                  </span>
                  {Array.from({ length: QUEUE_SIZE }).map((_, i) => (
                    <Skeleton key={i} className="h-11 w-full" />
                  ))}
                </div>
              )}
              {!tasksQ.isLoading && (tasksQ.isError || tasksQ.isPermissionDenied) && (
                <div className="flex items-center gap-3 px-5 py-5 text-sm" role="alert">
                  <Icon.cloudOff size={16} className="shrink-0 text-ink-sec" aria-hidden />
                  <span className="flex-1 text-ink-pri">
                    {tasksQ.isPermissionDenied
                      ? 'You don’t have access to this queue. Access is enforced on the server.'
                      : 'Couldn’t load your queue.'}
                  </span>
                  {!tasksQ.isPermissionDenied && (
                    <Button size="sm" variant="secondary" leading={<Icon.refresh size={14} />} onClick={tasksQ.refetch}>
                      Retry
                    </Button>
                  )}
                </div>
              )}
              {tasksReady && queue.length === 0 && (
                <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-good/15 text-good-text">
                    <Icon.check size={22} />
                  </div>
                  <p className="font-display font-bold text-ink-pri">You’re all caught up.</p>
                  <p className="text-sm text-ink-sec">Nice.</p>
                </div>
              )}
              {tasksReady && queue.length > 0 && (
                <ul aria-labelledby="work-queue-heading" className="divide-y divide-line" onKeyDown={roving.onKeyDown}>
                  {queue.map(({ task, contact }, i) => {
                    const overdue = isOverdue(task.dueAt);
                    return (
                      <li key={task.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-elev/40">
                        <StatusDot tone={overdue ? 'red' : 'amber'} />
                        <button
                          onClick={() => contact && nav(`/patients/${contact.id}`)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          {...roving.itemProps(i)}
                        >
                          {contact && <Avatar initials={initials(contact)} size={34} />}
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-ink-pri">
                              {contact ? fullName(contact) : 'Unknown'}
                            </span>
                            <span className="block truncate text-xs text-ink-sec">
                              {task.title} ·{' '}
                              {overdue && <span className="font-semibold text-bad-text">Overdue · </span>}
                              {relTime(task.dueAt)}
                            </span>
                          </span>
                        </button>
                        <Button
                          size="sm"
                          variant={task.kind === 'confirm' ? 'secondary' : 'primary'}
                          onClick={() => contact && nav(`/patients/${contact.id}`)}
                        >
                          {kindAction[task.kind]}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>

          {/* 4 · The full task list, collapsed to one row; it opens in the slide-over. */}
          <Card className="flex items-center gap-3 px-5 py-3.5">
            <Icon.tasks size={18} className="shrink-0 text-ink-sec" aria-hidden />
            <h2 className="font-display text-base font-bold text-ink-pri">Tasks</h2>
            {tasksReady ? (
              <Badge tone="neutral">
                <span aria-hidden>{openTasks.length}</span>
                <span className="sr-only">{openTasks.length} open</span>
              </Badge>
            ) : (
              <Skeleton className="h-5 w-8 rounded-full" />
            )}
            {tasksReady && overdueCount > 0 && (
              <span className="text-xs font-semibold text-bad-text">{overdueCount} overdue</span>
            )}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => openTasksDrawer('all')}
              className="ml-auto rounded text-sm font-semibold text-accent hover:underline"
            >
              View all tasks
            </button>
          </Card>
        </div>

        <Card className="p-5">
          <h2 className="mb-3 font-display text-lg font-bold text-ink-pri">Needs attention</h2>
          <div className="flex flex-col gap-2.5">
            {exc.map((e) => (
              <div
                key={e.id}
                className={cn(
                  'rounded-xl border p-3.5',
                  e.severity === 'bad' ? 'border-bad/30 bg-bad/5' : 'border-warn/30 bg-warn/5',
                )}
              >
                <div className="flex items-center gap-2">
                  <Icon.alert size={16} className={e.severity === 'bad' ? 'text-bad' : 'text-warn'} />
                  <span className="text-sm font-semibold text-ink-pri">{e.title}</span>
                </div>
                <p className="mt-1 pl-6 text-xs text-ink-sec">{e.detail}</p>
              </div>
            ))}
            {exc.length === 0 && <p className="text-sm text-ink-sec">Nothing flagged. Nice.</p>}
          </div>
        </Card>
      </div>

      <TaskSlideOver
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        filter={filter}
        onFilterChange={setFilter}
        tasks={slideOverTasks}
        contactFor={contactFor}
        isLoading={tasksQ.isLoading}
        isError={tasksQ.isError}
        isPermissionDenied={tasksQ.isPermissionDenied}
        onRetryLoad={tasksQ.refetch}
        settlingIds={settling}
        writeState={writeState}
        onComplete={complete}
        onRetryWrite={retryWrite}
        onOpenTasksPage={() => {
          setDrawerOpen(false);
          nav('/tasks');
        }}
      />
    </Page>
  );
}

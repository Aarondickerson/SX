import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page, PageHeader } from '@/components/PageHeader';
import { Badge, Card, Segmented, StatusDot } from '@/components/ui/primitives';
import { FollowUpsList } from '@/components/followups/FollowUpsList';
import { Icon } from '@/components/icons';
import { useDb } from '@/lib/useStore';
import { useSession } from '@/lib/session';
import { contactById } from '@/lib/selectors';
import { useContactsData, useSetTaskStatus, useTasksData } from '@/lib/data';
import { fullName, isOverdue, relTime } from '@/lib/format';
import type { Activity, Contact, ID, Task } from '@/lib/types';

type Tab = 'tasks' | 'activity';

function CompletedRow({ task, contact }: { task: Task; contact?: Contact }) {
  const { setStatus } = useSetTaskStatus({ optimistic: false });
  return (
    <div className="flex items-center gap-3 px-5 py-3.5">
      <button
        type="button"
        role="checkbox"
        aria-checked
        aria-label={`Reopen: ${task.title}`}
        onClick={() => void setStatus(task, false)}
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-good bg-good/20 text-good-text transition-colors"
      >
        <Icon.check size={14} />
      </button>
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-ink-ter line-through">{task.title}</div>
        <div className="truncate text-xs text-ink-sec">
          {contact ? `${fullName(contact)} · ` : ''}done {relTime(task.completedAt)}
        </div>
      </div>
    </div>
  );
}

export default function Tasks() {
  const db = useDb();
  const { locationId } = useSession();
  const nav = useNavigate();
  const [tab, setTab] = useState<Tab>('tasks');

  const tasksQ = useTasksData(locationId);
  const { contacts } = useContactsData(locationId);
  const contactMap = useMemo(() => new Map(contacts.map((c) => [c.id, c])), [contacts]);
  const contactFor = useCallback((id: ID) => contactMap.get(id), [contactMap]);
  const tasksReady = !tasksQ.isLoading && !tasksQ.isError && !tasksQ.isPermissionDenied;

  const open = tasksQ.tasks.filter((t) => t.status === 'open');
  const overdueCount = open.filter((t) => isOverdue(t.dueAt)).length;
  const done = useMemo(
    () =>
      tasksQ.tasks
        .filter((t) => t.status === 'done')
        .sort((a, b) => +new Date(b.completedAt ?? 0) - +new Date(a.completedAt ?? 0)),
    [tasksQ.tasks],
  );

  const activity = useMemo(() => {
    const ids = new Set(db.contacts.filter((c) => locationId === 'all' || locationId == null || c.locationId === locationId).map((c) => c.id));
    return db.activities.filter((a) => ids.has(a.contactId)).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 40);
  }, [db, locationId]);

  return (
    <Page className="max-w-[920px]">
      <PageHeader
        title="Tasks & activity"
        subtitle={
          tasksReady
            ? `${overdueCount} overdue · ${open.length - overdueCount} upcoming`
            : 'Follow-ups for this location'
        }
        actions={
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'tasks', label: 'Tasks' },
              { value: 'activity', label: 'Activity' },
            ]}
          />
        }
      />

      {tab === 'tasks' ? (
        <div className="flex flex-col gap-5">
          <FollowUpsList
            tasks={tasksQ.tasks}
            contactFor={contactFor}
            isLoading={tasksQ.isLoading}
            isError={tasksQ.isError}
            isPermissionDenied={tasksQ.isPermissionDenied}
            onRetryLoad={tasksQ.refetch}
            onOpenContact={(c) => nav(`/patients/${c.id}`)}
          />
          {tasksReady && done.length > 0 && (
            <Card className="overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3">
                <StatusDot tone="neutral" />
                <h2 className="font-display font-bold text-ink-pri">Completed</h2>
                <Badge tone="neutral">{done.length}</Badge>
              </div>
              <div className="divide-y divide-line border-t border-line">
                {done.map((t) => (
                  <CompletedRow key={t.id} task={t} contact={contactFor(t.contactId)} />
                ))}
              </div>
            </Card>
          )}
        </div>
      ) : (
        <Card className="p-5">
          <ol className="relative ml-1.5 border-l border-line pl-5">
            {activity.map((a: Activity) => {
              const c = contactById(db, a.contactId);
              return (
                <li key={a.id} className="relative pb-4">
                  <span className="absolute -left-[26px] top-1">
                    <StatusDot tone={a.kind === 'sync' ? 'green' : a.kind === 'stage_change' ? 'accent' : 'neutral'} size={9} />
                  </span>
                  <div className="text-sm text-ink-pri">
                    <button className="font-semibold hover:underline" onClick={() => c && nav(`/patients/${c.id}`)}>
                      {c ? fullName(c) : 'Unknown'}
                    </button>{' '}
                    <span className="text-ink-sec">— {a.summary}</span>
                  </div>
                  {a.detail && <div className="text-sm text-ink-sec">{a.detail}</div>}
                  <div className="mt-0.5 font-mono text-[10px] text-ink-ter">{relTime(a.createdAt)}</div>
                </li>
              );
            })}
          </ol>
        </Card>
      )}
    </Page>
  );
}

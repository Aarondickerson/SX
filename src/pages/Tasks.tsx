import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page, PageHeader } from '@/components/PageHeader';
import { Avatar, Badge, Card, Segmented, StatusDot } from '@/components/ui/primitives';
import { Icon } from '@/components/icons';
import { EmptyState } from '@/components/ui/states';
import { useDb } from '@/lib/useStore';
import { useSession } from '@/lib/session';
import { scopedTasks, contactById } from '@/lib/selectors';
import { useSetTaskStatus } from '@/lib/data';
import { fullName, initials, isOverdue, relTime } from '@/lib/format';
import type { Activity, Task } from '@/lib/types';
import { cn } from '@/lib/cn';

type Tab = 'tasks' | 'activity';

function TaskRow({ task }: { task: Task }) {
  const db = useDb();
  const nav = useNavigate();
  const { setStatus } = useSetTaskStatus();
  const c = contactById(db, task.contactId);
  const overdue = task.status === 'open' && isOverdue(task.dueAt);
  return (
    <div className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-elev/40">
      <button
        onClick={() => void setStatus(task, task.status !== 'done')}
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
          task.status === 'done' ? 'border-good bg-good/20 text-good' : 'border-line text-transparent hover:border-plum-bright',
        )}
        aria-label="Toggle task"
        aria-pressed={task.status === 'done'}
      >
        <Icon.check size={14} />
      </button>
      <button onClick={() => c && nav(`/patients/${c.id}`)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        {c && <Avatar initials={initials(c)} size={32} />}
        <div className="min-w-0">
          <div className={cn('truncate text-sm font-medium', task.status === 'done' ? 'text-ink-ter line-through' : 'text-ink-pri')}>
            {task.title}
          </div>
          <div className="truncate text-xs text-ink-sec">
            {c ? fullName(c) : 'Unknown'} · {task.status === 'done' ? `done ${relTime(task.completedAt)}` : `due ${relTime(task.dueAt)}`}
          </div>
        </div>
      </button>
      {overdue && <Badge tone="red">Overdue</Badge>}
    </div>
  );
}

export default function Tasks() {
  const db = useDb();
  const { locationId } = useSession();
  const nav = useNavigate();
  const [tab, setTab] = useState<Tab>('tasks');

  const tasks = scopedTasks(db, locationId);
  const groups = useMemo(() => {
    const open = tasks.filter((t) => t.status === 'open');
    return {
      overdue: open.filter((t) => isOverdue(t.dueAt)).sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt)),
      upcoming: open.filter((t) => !isOverdue(t.dueAt)).sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt)),
      done: tasks.filter((t) => t.status === 'done').sort((a, b) => +new Date(b.completedAt ?? 0) - +new Date(a.completedAt ?? 0)),
    };
  }, [tasks]);

  const activity = useMemo(() => {
    const ids = new Set(db.contacts.filter((c) => locationId === 'all' || locationId == null || c.locationId === locationId).map((c) => c.id));
    return db.activities.filter((a) => ids.has(a.contactId)).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 40);
  }, [db, locationId]);

  const sections: { key: string; label: string; items: Task[]; tone: 'red' | 'amber' | 'neutral' }[] = [
    { key: 'overdue', label: 'Overdue', items: groups.overdue, tone: 'red' },
    { key: 'upcoming', label: 'Upcoming', items: groups.upcoming, tone: 'amber' },
    { key: 'done', label: 'Completed', items: groups.done, tone: 'neutral' },
  ];

  return (
    <Page className="max-w-[920px]">
      <PageHeader
        title="Tasks & activity"
        subtitle={`${groups.overdue.length} overdue · ${groups.upcoming.length} upcoming`}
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
        tasks.length === 0 ? (
          <EmptyState title="No tasks" body="Create a task from any record to track a callback or follow-up." />
        ) : (
          <div className="flex flex-col gap-5">
            {sections
              .filter((s) => s.items.length > 0)
              .map((s) => (
                <Card key={s.key} className="overflow-hidden">
                  <div className="flex items-center gap-2 px-5 py-3">
                    <StatusDot tone={s.tone} />
                    <h2 className="font-display font-bold text-ink-pri">{s.label}</h2>
                    <Badge tone="neutral">{s.items.length}</Badge>
                  </div>
                  <div className="divide-y divide-line border-t border-line">
                    {s.items.map((t) => (
                      <TaskRow key={t.id} task={t} />
                    ))}
                  </div>
                </Card>
              ))}
          </div>
        )
      ) : (
        <Card className="p-5">
          <ol className="relative ml-1.5 border-l border-line pl-5">
            {activity.map((a: Activity) => {
              const c = contactById(db, a.contactId);
              return (
                <li key={a.id} className="relative pb-4">
                  <span className="absolute -left-[26px] top-1">
                    <StatusDot tone={a.kind === 'sync' ? 'green' : a.kind === 'stage_change' ? 'plum' : 'neutral'} size={9} />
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

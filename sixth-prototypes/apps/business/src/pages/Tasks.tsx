import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, ConfirmDialog, EmptyState, FilterChips, Input, Page, PageHeader, Select, TaskList, WriteStatus } from '@px/design-system';
import { useBusiness } from '../data/store';
import type { Task } from '../data/types';
import { deleteTask } from '../domain/actions';
import { useActor, useCan } from '../hooks/access';
import { useLoad, useWrite } from '../hooks/io';
import { useToggleTask } from '../hooks/useToggleTask';
import { LoadGate } from '../components/Page';
import { OWNERS, TaskForm } from '../components/TaskForm';
import { bucketOf, byDue, toTaskItem, type DueBucket } from '../components/taskItems';
import { ShowMore, useCapped } from '../components/ShowMore';

type View = 'open' | DueBucket | 'all';
const VIEWS: View[] = ['open', 'overdue', 'today', 'upcoming', 'done', 'all'];

export function TasksPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const actor = useActor();
  const s = useBusiness((x) => x);
  const { phase, retry } = useLoad('tasks');
  const { toggle, write: toggleWrite } = useToggleTask();
  const write = useWrite();
  const canWrite = useCan('business.task.create').allowed;
  const initial = params.get('view') as View | null;
  const [view, setView] = useState<View>(initial && VIEWS.includes(initial) ? initial : 'open');
  const [owner, setOwner] = useState('');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<{ open: boolean; task?: Task }>({ open: false });
  const [deleting, setDeleting] = useState<Task | null>(null);

  useEffect(() => {
    const tid = params.get('task');
    if (tid) setForm({ open: true, task: s.tasks.find((t) => t.id === tid) });
    if (params.get('new') === '1') setForm({ open: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inView = (t: Task) => view === 'all' || (view === 'open' ? !t.done : bucketOf(t) === view);
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    const nameOf = (id?: string) => s.customers.find((c) => c.id === id)?.name.toLowerCase() ?? '';
    return s.tasks
      .filter(inView)
      .filter((t) => !owner || t.owner === owner)
      .filter((t) => !n || t.title.toLowerCase().includes(n) || nameOf(t.customerId).includes(n))
      .sort(byDue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.tasks, s.customers, view, owner, q]);
  const cap = useCapped(rows, 25, `${view}|${owner}|${q}`);
  const count = (v: View) => s.tasks.filter((t) => (!owner || t.owner === owner) && (v === 'all' || (v === 'open' ? !t.done : bucketOf(t) === v))).length;
  const pick = (v: View) => {
    setView(v);
    setParams(v === 'open' ? {} : { view: v }, { replace: true });
  };

  return (
    <Page>
      <PageHeader
        title="Tasks & follow-ups"
        description="Everything with an owner and a due time. Overdue and due-today items also appear in Today."
        actions={
          canWrite && (
            <Button variant="primary" icon="plus" onClick={() => setForm({ open: true })}>
              New follow-up
            </Button>
          )
        }
      />
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-3">
          <div className="min-w-[220px] flex-1">
            <Input aria-label="Search tasks" placeholder="Search by task or person" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select aria-label="Filter by owner" value={owner} onChange={(e) => setOwner(e.target.value)} className="w-[200px]">
            <option value="">Everyone</option>
            {OWNERS.map((o) => (
              <option key={o} value={o}>
                {o === actor.name ? `${o} (you)` : o}
              </option>
            ))}
          </Select>
        </div>
        <FilterChips
          label="Due"
          value={view}
          onChange={pick}
          options={[
            { value: 'open', label: 'Open', count: count('open') },
            { value: 'overdue', label: 'Overdue', count: count('overdue') },
            { value: 'today', label: 'Due today', count: count('today') },
            { value: 'upcoming', label: 'Upcoming', count: count('upcoming') },
            { value: 'done', label: 'Done', count: count('done') },
            { value: 'all', label: 'All', count: count('all') },
          ]}
        />
      </div>
      <LoadGate phase={phase} retry={retry} label="tasks" rows={6}>
        {rows.length ? (
          <>
          <TaskList
            label="Tasks"
            items={cap.visible.map((t) => toTaskItem(t, s.customers))}
            onToggle={toggle}
            onOpen={(id) => {
              const t = s.tasks.find((x) => x.id === id);
              if (t?.customerId) navigate(`/customers/${t.customerId}?tab=follow-ups`);
              else setForm({ open: true, task: t });
            }}
            actions={(it) =>
              canWrite ? (
                <span className="flex">
                  <Button size="sm" variant="quiet" aria-label={`Edit "${it.title}"`} onClick={() => setForm({ open: true, task: s.tasks.find((t) => t.id === it.id) })}>
                    Edit
                  </Button>
                  <Button size="sm" variant="quiet" aria-label={`Delete "${it.title}"`} onClick={() => setDeleting(s.tasks.find((t) => t.id === it.id) ?? null)}>
                    Delete
                  </Button>
                </span>
              ) : null
            }
          />
          <ShowMore cap={cap} noun="tasks" />
          </>
        ) : (
          <EmptyState icon="check" title={view === 'overdue' ? 'Nothing overdue' : 'No tasks here'} body="Change the filter, or create a follow-up." />
        )}
        <WriteStatus phase={toggleWrite.phase === 'idle' ? write.phase : toggleWrite.phase} onRetry={toggleWrite.phase === 'failed' ? toggleWrite.retry : write.retry} />
      </LoadGate>
      <TaskForm open={form.open} existing={form.task} onClose={() => setForm({ open: false })} />
      <ConfirmDialog
        open={!!deleting}
        tone="danger"
        title="Delete this follow-up?"
        description={`"${deleting?.title}" will be removed from Today and its record.`}
        confirmLabel="Delete follow-up"
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const t = deleting;
          setDeleting(null);
          if (t) void write.run(() => deleteTask(t.id, actor.name), { success: `Deleted: ${t.title}` });
        }}
      />
    </Page>
  );
}

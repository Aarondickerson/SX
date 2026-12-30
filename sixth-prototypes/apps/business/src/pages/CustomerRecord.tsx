import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button, ConfirmDialog, EmptyState, Icon, SimulatedTag, Status, TaskList, WriteStatus } from '@px/design-system';
import { useBusiness, useConfig } from '../data/store';
import { cancelVisit, confirmVisit, deleteCustomer, deleteTask, unlinkInquiry } from '../domain/actions';
import { useActor, useCan } from '../hooks/access';
import { OPS, useLoad, useWrite } from '../hooks/io';
import { useToggleTask } from '../hooks/useToggleTask';
import { useShell, useSixthContext } from '../shell/BusinessShell';
import { CustomerForm } from '../components/CustomerForm';
import { TaskForm } from '../components/TaskForm';
import { VisitForm } from '../components/VisitForm';
import { ActivityList } from '../components/ActivityList';
import { LoadGate, Page, fmtDateTime } from '../components/Page';
import { TabPanel, Tabs } from '../components/Tabs';
import { byDue, toTaskItem } from '../components/taskItems';
import type { Task } from '../data/types';

type Tab = 'overview' | 'follow-ups' | 'visits';
const STATUS_TONE = { new: 'accent', active: 'good', inactive: 'neutral' } as const;
const VISIT_STATUS = {
  requested: { tone: 'warn', label: 'Requested, not booked' },
  confirmed: { tone: 'good', label: 'Confirmed' },
  unconfirmed: { tone: 'warn', label: 'Unconfirmed' },
  cancelled: { tone: 'neutral', label: 'Cancelled' },
} as const;

export function CustomerRecordPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const cfg = useConfig();
  const actor = useActor();
  const { askSixth, sixthEnabled } = useShell();
  const s = useBusiness((x) => x);
  const c = s.customers.find((x) => x.id === id);
  const { phase, retry } = useLoad(`customer-${id}`);
  const { toggle, write: toggleWrite } = useToggleTask();
  const write = useWrite();
  const canWrite = useCan('business.customer.update').allowed;
  const canDelete = useCan('business.customer.delete').allowed;
  const canTasks = useCan('business.task.create').allowed;
  const canRequest = useCan('business.appointment.request').allowed;
  const canConfirm = useCan('business.appointment.confirm').allowed;
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [taskForm, setTaskForm] = useState<{ open: boolean; task?: Task }>({ open: false });
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [visitOpen, setVisitOpen] = useState(false);
  const tab = (params.get('tab') as Tab) || 'overview';
  useSixthContext(c ? { label: c.name, recordId: c.id, route: `/customers/${c.id}` } : null);

  if (!c)
    return (
      <Page width="narrow">
        <EmptyState
          icon="search"
          title={`This ${cfg.terms.customer.toLowerCase()} isn't on file`}
          body="It may have been deleted, or the prototype data was reset."
          action={<Button onClick={() => navigate('/customers')}>Back to {cfg.terms.customers}</Button>}
        />
      </Page>
    );

  const linked = s.inquiries.filter((i) => i.customerId === c.id && i.status === 'linked');
  const custTasks = s.tasks.filter((t) => t.customerId === c.id).sort(byDue);
  const visits = s.appointments.filter((a) => a.customerId === c.id).sort((a, b) => b.start.localeCompare(a.start));
  const history = s.activity.filter((a) => a.customerId === c.id).sort((a, b) => b.at.localeCompare(a.at));
  const openCount = custTasks.filter((t) => !t.done).length;

  return (
    <Page>
      <nav aria-label="Breadcrumb" className="text-sm">
        <Link to="/customers" className="inline-flex min-h-9 items-center gap-1 text-ink-strong underline-offset-2 hover:underline">
          <Icon name="chevronLeft" size={16} />
          {cfg.terms.customers}
        </Link>
      </nav>

      <LoadGate phase={phase} retry={retry} label="this record" rows={5}>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="eyebrow mb-1">{cfg.terms.customer}</div>
            <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-ink md:text-[28px]">{c.name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-strong">
              <Status tone={STATUS_TONE[c.status]}>{c.status[0].toUpperCase() + c.status.slice(1)}</Status>
              {c.phone && <span className="font-mono tabular">{c.phone}</span>}
              {c.email && <span>{c.email}</span>}
              {c.tags.map((t) => (
                <span key={t} className="rounded-full border border-line px-2 py-0.5 text-xs">
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {sixthEnabled && (
              <Button icon="sparkle" onClick={() => askSixth(`Follow up with ${c.name.split(' ')[0]} tomorrow`)}>
                Ask Sixth
              </Button>
            )}
            {canWrite && (
              <Button icon="edit" onClick={() => setEditing(true)}>
                Edit
              </Button>
            )}
            {canDelete && (
              <Button variant="danger" icon="trash" onClick={() => setDeleting(true)}>
                Delete
              </Button>
            )}
          </div>
        </header>

        {linked.length > 0 && (
          <section aria-label="Linked inquiries" className="flex flex-col gap-2">
            {linked.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-input border border-line bg-surface px-3 py-2 text-sm">
                <span className="inline-flex items-center gap-2">
                  <Icon name="link" size={16} className="text-accent" />
                  <span>
                    {i.resolution === 'created' ? 'Created from' : 'Associated with'} the {i.source.replace('_', ' ')} inquiry “{i.reason}”
                    <span className="text-muted"> · {i.resolvedBy ?? 'staff'} · not merged</span>
                  </span>
                </span>
                <span className="flex gap-2">
                  <Link to={`/inquiries/${i.id}`} className="inline-flex min-h-9 items-center text-sm font-medium text-accent underline-offset-2 hover:underline">
                    Open inquiry
                  </Link>
                  {i.resolution === 'associated' && canWrite && (
                    <Button size="sm" variant="quiet" onClick={() => void write.run(() => unlinkInquiry(i.id, actor.name), { success: 'Unlinked. Both records are unchanged.' })}>
                      Unlink
                    </Button>
                  )}
                </span>
              </div>
            ))}
            <WriteStatus phase={write.phase} onRetry={write.retry} />
          </section>
        )}

        <div>
          <Tabs
            idBase="rec"
            label="Record sections"
            value={tab}
            onChange={(v) => setParams({ tab: v }, { replace: true })}
            tabs={[
              { value: 'overview', label: 'Overview' },
              { value: 'follow-ups', label: 'Follow-ups', count: openCount },
              { value: 'visits', label: 'Visits', count: visits.filter((v) => v.status !== 'cancelled').length },
            ]}
          />
          <TabPanel idBase="rec" value={tab}>
            {tab === 'overview' && (
              <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
                <section aria-labelledby="notes-h">
                  <h2 id="notes-h" className="text-[15px] font-semibold text-ink">
                    Notes
                  </h2>
                  <p className="mt-2 whitespace-pre-line text-sm text-ink-strong">{c.notes || 'No notes yet.'}</p>
                  <h2 className="mt-6 text-[15px] font-semibold text-ink">At a glance</h2>
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                    <dt className="text-muted">Open follow-ups</dt>
                    <dd className="text-ink">{openCount}</dd>
                    <dt className="text-muted">Next visit</dt>
                    <dd className="text-ink">
                      {(() => {
                        const v = visits.filter((x) => x.status !== 'cancelled' && new Date(x.start) > new Date()).sort((a, b) => a.start.localeCompare(b.start))[0];
                        return v ? `${fmtDateTime.format(new Date(v.start))} · ${VISIT_STATUS[v.status].label}` : 'None on file';
                      })()}
                    </dd>
                    <dt className="text-muted">Added</dt>
                    <dd className="text-ink">{c.createdAt ? fmtDateTime.format(new Date(c.createdAt)) : 'Before this prototype'}</dd>
                  </dl>
                </section>
                <section aria-labelledby="hist-h">
                  <h2 id="hist-h" className="text-[15px] font-semibold text-ink">
                    History
                  </h2>
                  <div className="mt-1">
                    <ActivityList items={history} label={`${c.name} history`} />
                  </div>
                </section>
              </div>
            )}

            {tab === 'follow-ups' && (
              <section aria-label="Follow-ups">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm text-muted">Open follow-ups also appear in Today for their owner.</p>
                  {canTasks && (
                    <Button variant="primary" size="sm" icon="plus" onClick={() => setTaskForm({ open: true })}>
                      New follow-up
                    </Button>
                  )}
                </div>
                {custTasks.length ? (
                  <TaskList
                    label={`${c.name} follow-ups`}
                    items={custTasks.map((t) => toTaskItem(t, s.customers, { showPerson: false }))}
                    onToggle={toggle}
                    onOpen={(tid) => setTaskForm({ open: true, task: custTasks.find((t) => t.id === tid) })}
                    actions={(it) =>
                      canTasks ? (
                        <span className="flex">
                          <Button size="sm" variant="quiet" aria-label={`Edit "${it.title}"`} onClick={() => setTaskForm({ open: true, task: custTasks.find((t) => t.id === it.id) })}>
                            Edit
                          </Button>
                          <Button size="sm" variant="quiet" aria-label={`Delete "${it.title}"`} onClick={() => setDeletingTask(custTasks.find((t) => t.id === it.id) ?? null)}>
                            Delete
                          </Button>
                        </span>
                      ) : null
                    }
                  />
                ) : (
                  <EmptyState icon="check" title="No follow-ups" body="Add one so it shows up in Today." />
                )}
                <div className="mt-2">
                  <WriteStatus phase={toggleWrite.phase} onRetry={toggleWrite.retry} />
                </div>
              </section>
            )}

            {tab === 'visits' && (
              <section aria-label="Visits">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm text-muted">
                    <SimulatedTag>Practice system</SimulatedTag> Visits live in the practice system. A request is not a booking.
                  </p>
                  {canRequest && (
                    <Button variant="primary" size="sm" icon="calendar" onClick={() => setVisitOpen(true)}>
                      Request appointment
                    </Button>
                  )}
                </div>
                {visits.length ? (
                  <ul role="list" className="divide-y divide-line border-y border-line">
                    {visits.map((v) => (
                      <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                        <div>
                          <div className="text-sm font-medium text-ink">{v.title}</div>
                          <div className="font-mono text-xs text-muted tabular">{fmtDateTime.format(new Date(v.start))}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Status tone={VISIT_STATUS[v.status].tone}>{VISIT_STATUS[v.status].label}</Status>
                          {v.status === 'requested' && canConfirm && (
                            <Button size="sm" onClick={() => void write.run(() => confirmVisit(v.id, actor.name), { op: OPS.pms, success: `Practice system confirmed ${v.title} (simulated).` })}>
                              Record confirmation
                            </Button>
                          )}
                          {(v.status === 'requested' || v.status === 'confirmed' || v.status === 'unconfirmed') && canRequest && new Date(v.start) > new Date() && (
                            <Button size="sm" variant="quiet" onClick={() => void write.run(() => cancelVisit(v.id, actor.name), { op: OPS.pms, success: `Cancelled ${v.title}.` })}>
                              Cancel
                            </Button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState icon="calendar" title="No visits on file" body="Request an appointment and it will show here as Requested until the practice system confirms." />
                )}
                <div className="mt-2">
                  <WriteStatus phase={write.phase} onRetry={write.retry} />
                </div>
              </section>
            )}
          </TabPanel>
        </div>
      </LoadGate>

      <CustomerForm open={editing} onClose={() => setEditing(false)} existing={c} />
      <TaskForm open={taskForm.open} existing={taskForm.task} defaults={{ customerId: c.id }} onClose={() => setTaskForm({ open: false })} />
      <VisitForm open={visitOpen} onClose={() => setVisitOpen(false)} customerId={c.id} />
      <ConfirmDialog
        open={deleting}
        tone="danger"
        title={`Delete ${c.name}?`}
        description={`This removes the record, ${openCount} open follow-up${openCount === 1 ? '' : 's'} and their visit requests. Linked inquiries go back to review. History entries stay. Prototype data only.`}
        confirmLabel="Delete record"
        onCancel={() => setDeleting(false)}
        onConfirm={async () => {
          setDeleting(false);
          const r = await write.run(() => (deleteCustomer(c.id, actor.name), true), { success: `Deleted ${c.name}` });
          if (r) navigate('/customers');
        }}
      />
      <ConfirmDialog
        open={!!deletingTask}
        tone="danger"
        title="Delete this follow-up?"
        description={`"${deletingTask?.title}" will be removed from Today and this record.`}
        confirmLabel="Delete follow-up"
        onCancel={() => setDeletingTask(null)}
        onConfirm={() => {
          const t = deletingTask;
          setDeletingTask(null);
          if (t) void write.run(() => deleteTask(t.id, actor.name), { success: `Deleted: ${t.title}` });
        }}
      />
    </Page>
  );
}

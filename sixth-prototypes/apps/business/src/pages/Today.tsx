import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AgendaList, Button, Card, Drawer, EmptyState, Grid, GridItem, Page, PageHeader, Segmented, SimulatedTag, SixthAttribution, TaskList, WriteStatus, SectionHeading } from '@px/design-system';
import { greeting, isSameDay } from '@px/prototype-data';
import { canSee } from '../config/roles';
import { moduleEnabled } from '../config/nav';
import { useBusiness, useConfig } from '../data/store';
import { useRole } from '../hooks/access';
import { useLoad } from '../hooks/io';
import { useToggleTask } from '../hooks/useToggleTask';
import { LoadGate, fmtDate, fmtTime } from '../components/Page';
import { bucketOf, byDue, toTaskItem, type DueBucket } from '../components/taskItems';
import { useShell } from '../shell/BusinessShell';
import { businessIntelligence } from '../config/intelligence';
import { ShowMore, useCapped } from '../components/ShowMore';

const TEAM_ROLES = ['office_manager', 'leadership', 'workspace_admin'];

export function TodayPage() {
  const role = useRole();
  const cfg = useConfig();
  const navigate = useNavigate();
  const { sixthEnabled } = useShell();
  const outage = useSyncExternalStore(businessIntelligence.subscribe, businessIntelligence.isOutage, businessIntelligence.isOutage);
  // The counts are computed, so they stay during an outage; only Sixth's voice goes.
  const briefed = sixthEnabled && !outage;
  const s = useBusiness((x) => x);
  const { phase, retry } = useLoad('today');
  const { toggle, write } = useToggleTask();
  const [scope, setScope] = useState<'mine' | 'team'>(TEAM_ROLES.includes(role.key) ? 'team' : 'mine');
  const [allOpen, setAllOpen] = useState(false);
  const [bucket, setBucket] = useState<Exclude<DueBucket, 'done'>>('overdue');
  const [showSources, setShowSources] = useState(false);
  const queueRef = useRef<HTMLHeadingElement>(null);

  const scoped = useMemo(() => s.tasks.filter((t) => scope === 'team' || t.owner === role.person), [s.tasks, scope, role.person]);
  const attention = useMemo(
    () => scoped.filter((t) => ((bucketOf(t) === 'overdue' || bucketOf(t) === 'today') && !t.done) || (t.done && t.completedAt && isSameDay(t.completedAt))).sort(byDue),
    [scoped],
  );
  const open = attention.filter((t) => !t.done);
  const overdue = open.filter((t) => bucketOf(t) === 'overdue').length;
  const showSchedule = cfg.preferences.todaySchedule && moduleEnabled(cfg, 'schedule') && canSee(role, 'schedule');
  const showInquiries = cfg.preferences.todayInquiries && canSee(role, 'inquiries');
  const todays = s.appointments.filter((a) => isSameDay(a.start) && a.status !== 'cancelled');
  const unconfirmed = todays.filter((a) => a.kind === 'visit' && a.status !== 'confirmed').length;
  const newInquiries = s.inquiries.filter((i) => i.status === 'new');
  const nameOf = (id?: string) => s.customers.find((c) => c.id === id)?.name;

  const openTask = (id: string) => {
    const t = s.tasks.find((x) => x.id === id);
    setAllOpen(false);
    navigate(t?.customerId ? `/customers/${t.customerId}?tab=follow-ups` : `/tasks?task=${id}`);
  };

  const queueCap = useCapped(attention, 8, scope);
  const inquiryCap = useCapped(newInquiries, 5);

  const drawerTasks = scoped.filter((t) => bucketOf(t) === bucket).sort(byDue);
  const bucketCount = (b: DueBucket) => scoped.filter((t) => bucketOf(t) === b).length;

  const parts = [
    `${overdue} overdue follow-up${overdue === 1 ? '' : 's'}`,
    `${open.length - overdue} due today`,
    showSchedule ? `${unconfirmed} visit${unconfirmed === 1 ? '' : 's'} today not yet confirmed` : null,
    showInquiries ? `${newInquiries.length} new inquir${newInquiries.length === 1 ? 'y' : 'ies'} to review` : null,
  ].filter(Boolean);

  return (
    <Page>
      <PageHeader
        title={`${greeting()}, ${role.person.startsWith('Dr. ') ? `Dr. ${role.person.split(' ').at(-1)}` : role.person.split(' ')[0]}`}
        meta={`${fmtDate.format(new Date())} · ${role.label} · ${cfg.brand.location}`}
      />

      <LoadGate phase={phase} retry={retry} label="Today" rows={5}>
        <Card tone={briefed ? 'sixth' : 'default'} label={briefed ? 'Sixth briefing' : 'Summary'} className="gap-0">
          <h2 id="briefing" className="sr-only">
            {briefed ? 'Sixth briefing' : 'Summary'}
          </h2>
          {briefed ? <SixthAttribution /> : <div className="eyebrow">Summary</div>}
          <p className="mt-1.5 text-body text-ink">
            {open.length === 0 && newInquiries.length === 0 ? 'Nothing needs attention right now.' : `${parts.join(', ')}.`}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <button type="button" className="min-h-control-sm text-body font-medium text-accent underline-offset-2 hover:underline" onClick={() => queueRef.current?.focus()}>
              Review attention
            </button>
            <button type="button" aria-expanded={showSources} className="min-h-control-sm text-body text-ink-strong underline-offset-2 hover:underline" onClick={() => setShowSources((v) => !v)}>
              {showSources ? 'Hide sources' : 'View sources'}
            </button>
          </div>
          {showSources && (
            <ul className="mt-2 list-disc pl-5 text-caption text-muted">
              <li>Tasks & follow-ups (this workspace, live)</li>
              {showInquiries && <li>Inquiries (this workspace, live)</li>}
              {showSchedule && <li>Practice system schedule — simulated, synced 4 min ago</li>}
              <li>{briefed ? 'Counts are computed, not generated; Sixth only words them.' : 'Counts are computed, not generated.'}</li>
            </ul>
          )}
        </Card>

        {/* Columns follow the content width, so the open Sixth panel stacks them rather than squeezing them. */}
        <Grid className="gap-y-section">
          <GridItem span={{ md: 8, lg: showSchedule ? 7 : 12 }}>
            <section aria-labelledby="queue">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="queue" ref={queueRef} tabIndex={-1} className="text-h3 text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent">
                  Work queue
                </h2>
                <div className="flex items-center gap-2">
                  <Segmented
                    label="Whose work"
                    value={scope}
                    onChange={setScope}
                    options={[
                      { value: 'mine', label: 'Mine' },
                      { value: 'team', label: 'Team' },
                    ]}
                  />
                  <Button size="sm" variant="quiet" onClick={() => setAllOpen(true)}>
                    See all
                  </Button>
                </div>
              </div>
              <div className="mt-3">
                {attention.length ? (
                  <>
                    <TaskList items={queueCap.visible.map((t) => toTaskItem(t, s.customers))} onToggle={toggle} onOpen={openTask} label="Work queue" />
                    <ShowMore cap={queueCap} noun="follow-ups" />
                  </>
                ) : (
                  <EmptyState icon="check" title="Nothing overdue or due today" body={scope === 'mine' ? 'Switch to Team to see everyone’s work, or open See all for what’s coming up.' : 'Open See all for upcoming follow-ups.'} />
                )}
                <div className="mt-2">
                  <WriteStatus phase={write.phase} onRetry={write.retry} />
                </div>
              </div>
            </section>
          </GridItem>

          {showSchedule && (
            <GridItem span={{ md: 8, lg: 5 }}>
              <section aria-labelledby="schedule">
                <SectionHeading
                  id="schedule"
                  title="Today's schedule"
                  action={
                    <span className="flex items-center gap-2">
                      <SimulatedTag className="hidden sm:inline-flex">Simulated PMS</SimulatedTag>
                      <Link to="/schedule" className="hidden min-h-control-sm items-center text-body font-medium text-accent underline-offset-2 hover:underline sm:inline-flex">
                        Open
                      </Link>
                    </span>
                  }
                />
                {/* On phones the link sits on the left, clear of the floating Sixth button. */}
                <p className="mt-1 flex flex-col items-start text-caption text-muted sm:hidden">
                  From the practice system (simulated)
                  <Link to="/schedule" className="inline-flex min-h-control-sm items-center text-body font-medium text-accent underline-offset-2 hover:underline">
                    Open schedule
                  </Link>
                </p>
                <div className="mt-3">
                  <AgendaList
                    label="Today's schedule"
                    emptyText="Nothing scheduled today."
                    onOpen={(id) => {
                      const a = s.appointments.find((x) => x.id === id);
                      navigate(a?.customerId ? `/customers/${a.customerId}?tab=visits` : '/schedule');
                    }}
                    entries={todays.map((a) => ({
                      id: a.id,
                      title: a.kind === 'internal' ? a.title : `${nameOf(a.customerId) ?? 'Unknown'} · ${a.title}`,
                      start: a.start,
                      end: a.end,
                      meta: a.kind === 'internal' ? 'Internal' : a.status === 'confirmed' ? 'Confirmed' : a.status === 'requested' ? 'Requested, not booked' : 'Unconfirmed',
                      tone: a.kind === 'internal' ? 'neutral' : a.status === 'confirmed' ? 'good' : 'warn',
                      simulated: a.kind === 'visit',
                    }))}
                  />
                </div>
              </section>
            </GridItem>
          )}
        </Grid>

        {showInquiries && (
          <section aria-labelledby="inquiries">
            <SectionHeading
              id="inquiries"
              title="New inquiries"
              action={
                <Link to="/inquiries" className="inline-flex min-h-control-sm items-center text-body font-medium text-accent underline-offset-2 hover:underline">
                  All inquiries
                </Link>
              }
            />
            <ul role="list" className="mt-3 divide-y divide-line">
              {inquiryCap.visible.map((i) => (
                <li key={i.id}>
                  <Link to={`/inquiries/${i.id}`} className="flex min-h-control items-baseline justify-between gap-4 py-2.5 hover:bg-elevated">
                    <span>
                      <span className="block text-body font-medium text-ink">{i.name}</span>
                      <span className="block text-caption text-muted">{i.reason}</span>
                    </span>
                    <span className="shrink-0 font-mono text-micro text-muted tabular">Review · {fmtTime.format(new Date(i.receivedAt))}</span>
                  </Link>
                </li>
              ))}
              {newInquiries.length === 0 && <li className="py-3 text-body text-muted">No new inquiries. New ones appear here as they arrive.</li>}
            </ul>
            <ShowMore cap={inquiryCap} noun="new inquiries" />
          </section>
        )}
      </LoadGate>

      <Drawer open={allOpen} onClose={() => setAllOpen(false)} title={scope === 'mine' ? 'My tasks' : 'Team tasks'} width={460}>
        <Segmented
          label="Due"
          value={bucket}
          onChange={setBucket}
          options={[
            { value: 'overdue', label: `Overdue (${bucketCount('overdue')})` },
            { value: 'today', label: `Due today (${bucketCount('today')})` },
            { value: 'upcoming', label: `Upcoming (${bucketCount('upcoming')})` },
          ]}
        />
        <div className="mt-4">
          {drawerTasks.length ? (
            <TaskList items={drawerTasks.map((t) => toTaskItem(t, s.customers))} onToggle={toggle} onOpen={openTask} label={`${bucket} tasks`} />
          ) : (
            <p className="py-3 text-body text-muted">Nothing here.</p>
          )}
        </div>
        <Link to="/tasks" onClick={() => setAllOpen(false)} className="mt-4 inline-block text-body font-medium text-accent underline-offset-2 hover:underline">
          Open Tasks & follow-ups
        </Link>
      </Drawer>
    </Page>
  );
}

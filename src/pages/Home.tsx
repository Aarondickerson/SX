import { useNavigate } from 'react-router-dom';
import { Page } from '@/components/PageHeader';
import { Avatar, Button, Card, StatusDot } from '@/components/ui/primitives';
import { SixthAnswer } from '@/components/sixth/SixthAnswer';
import type { SixthSource } from '@/lib/sixth/sources';
import { Icon } from '@/components/icons';
import { useDb } from '@/lib/useStore';
import { useSession } from '@/lib/session';
import { toggleTask } from '@/lib/actions';
import { exceptions, kpis, latestSync, workQueue } from '@/lib/selectors';
import { greeting, initials, isOverdue, relTime, todayLabel } from '@/lib/format';
import type { TaskKind } from '@/lib/types';
import { cn } from '@/lib/cn';

const kindAction: Record<TaskKind, string> = {
  call: 'Call',
  message: 'Message',
  confirm: 'Confirm',
  followup: 'Open',
  review: 'Review',
};

export default function Home() {
  const db = useDb();
  const { locationId, user, location } = useSession();
  const nav = useNavigate();

  const k = kpis(db, locationId);
  const queue = workQueue(db, locationId).slice(0, 6);
  const exc = exceptions(db, locationId);
  const sync = latestSync(db, locationId);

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
    { label: 'New inquiries', value: k.newInquiries, foot: `${k.newInquiriesRecent} new today`, tone: 'plum' as const },
    { label: 'Open follow-ups', value: k.followUps, foot: `${k.followUpsOverdue} overdue`, tone: k.followUpsOverdue ? ('amber' as const) : ('green' as const) },
    { label: 'Unconfirmed visits', value: k.unconfirmed, foot: 'needs confirmation', tone: 'amber' as const },
  ];

  return (
    <Page>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-bold tracking-tight text-ink-pri">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-ink-sec">
            {k.followUpsOverdue + k.unconfirmed} items need attention · {todayLabel()}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink-pri">
          <Icon.pin size={16} className="text-ink-sec" />
          {scopeLabel}
        </div>
      </div>

      <div className="mb-5">
        <SixthAnswer
          actions={[
            { label: 'Review what needs attention', onClick: () => nav('/tasks'), primary: true },
          ]}
          limitation={
            sync
              ? undefined
              : 'Eaglesoft sync status is unavailable, so some counts may be out of date.'
          }
          sources={{ module: 'patients', candidates: groundingSources }}
        >
          {k.followUpsOverdue + k.unconfirmed} items need attention: {k.followUpsOverdue} overdue follow-up
          {k.followUpsOverdue === 1 ? '' : 's'}, {k.unconfirmed} unconfirmed visit
          {k.unconfirmed === 1 ? '' : 's'}.{' '}
          {sync ? `Eaglesoft synced ${relTime(sync)}.` : ''}
        </SixthAnswer>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="p-4">
            <div className="text-sm text-ink-sec">{c.label}</div>
            <div className="mt-1 font-display text-4xl font-bold text-ink-pri">{c.value}</div>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-sec">
              <StatusDot tone={c.tone} size={6} />
              {c.foot}
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-display text-lg font-bold text-ink-pri">Your work queue</h2>
            <button className="text-sm font-medium text-plum-bright hover:underline" onClick={() => nav('/tasks')}>
              See all
            </button>
          </div>
          <div className="divide-y divide-line border-t border-line">
            {queue.map(({ task, contact }) => {
              const overdue = isOverdue(task.dueAt) && task.status === 'open';
              return (
                <div key={task.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-elev/40">
                  <button
                    onClick={() => toggleTask(task, user?.id)}
                    className="flex h-5 w-5 items-center justify-center rounded-md border border-line text-transparent hover:border-plum-bright"
                    aria-label="Complete task"
                  >
                    <Icon.check size={14} />
                  </button>
                  <StatusDot tone={overdue ? 'red' : 'amber'} />
                  <button
                    onClick={() => contact && nav(`/patients/${contact.id}`)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {contact && <Avatar initials={initials(contact)} size={34} />}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink-pri">
                        {contact ? `${contact.firstName} ${contact.lastName}` : 'Unknown'}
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
                </div>
              );
            })}
            {queue.length === 0 && (
              <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-good/15 text-good">
                  <Icon.check size={22} />
                </div>
                <p className="font-display font-bold text-ink-pri">You’re all caught up</p>
                <p className="text-sm text-ink-sec">No open tasks for this location right now.</p>
              </div>
            )}
          </div>
        </Card>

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
    </Page>
  );
}

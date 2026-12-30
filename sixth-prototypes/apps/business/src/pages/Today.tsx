import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AgendaList, SectionHeading, SimulatedTag, SixthAttribution, TaskList, useAnnouncer, type TaskItem } from '@px/design-system';
import { greeting, isOverdue, isSameDay } from '@px/prototype-data';
import { activity, tasks, useBusiness } from '../data/store';
import { useRole } from '../shell/BusinessShell';

const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

export function TodayPage() {
  const role = useRole();
  const { announce } = useAnnouncer();
  const s = useBusiness((x) => x);
  const nameOf = (id?: string) => s.customers.find((c) => c.id === id)?.name;

  const attention = useMemo(
    () =>
      s.tasks
        .filter((t) => (isOverdue(t.due) || isSameDay(t.due)) && (!t.done || (t.updatedAt !== undefined && isSameDay(t.updatedAt))))
        .sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due)),
    [s.tasks],
  );
  const open = attention.filter((t) => !t.done);
  const overdue = open.filter((t) => isOverdue(t.due)).length;
  const todays = s.appointments.filter((a) => isSameDay(a.start));
  const unconfirmed = todays.filter((a) => a.status !== 'confirmed').length;
  const newInquiries = s.inquiries.filter((i) => i.status === 'new');

  const items: TaskItem[] = attention.map((t) => ({
    id: t.id,
    title: nameOf(t.customerId) ? `${nameOf(t.customerId)} — ${t.title.toLowerCase()}` : t.title,
    done: t.done,
    status: isOverdue(t.due) ? { tone: 'bad', label: 'Overdue' } : { tone: 'warn', label: `Due ${timeFmt.format(new Date(t.due))}` },
    meta: `Owner: ${t.owner}`,
  }));

  const toggle = (id: string, done: boolean) => {
    const t = tasks.update(id, { done });
    activity.create({ at: new Date().toISOString(), actor: role.person, customerId: t.customerId, text: `${done ? 'Completed' : 'Reopened'} "${t.title}".` });
    announce(done ? `Completed: ${t.title}` : `Reopened: ${t.title}`, { tone: 'good' });
  };

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-8 px-5 py-7 md:px-8">
      <header>
        <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink">
          {greeting()}, {role.person.split(' ')[0]}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {open.length} items need attention · {dateFmt.format(new Date())} · {role.label}
        </p>
      </header>

      <section aria-labelledby="sixth-answer" className="rounded-card border border-ai-border bg-ai-surface px-5 py-4">
        <h2 id="sixth-answer" className="sr-only">
          Sixth summary
        </h2>
        <SixthAttribution />
        <p className="mt-1.5 text-[15px] text-ink">
          {open.length} items need attention: {overdue} overdue follow-up{overdue === 1 ? '' : 's'}, {unconfirmed} unconfirmed visit
          {unconfirmed === 1 ? '' : 's'} today, {newInquiries.length} new inquir{newInquiries.length === 1 ? 'y' : 'ies'}.
        </p>
        <p className="mt-1 text-xs text-muted">Sources: Tasks, Inquiries, practice system (simulated, synced 4 min ago).</p>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr]">
        <section aria-labelledby="queue">
          <SectionHeading
            id="queue"
            title="Your work queue"
            action={
              <Link to="/tasks" className="text-sm font-medium text-accent underline-offset-2 hover:underline">
                All tasks
              </Link>
            }
          />
          <div className="mt-3">
            {items.length ? (
              <TaskList items={items} onToggle={toggle} label="Work queue" />
            ) : (
              <p className="py-3 text-sm text-muted">Nothing overdue or due today. </p>
            )}
          </div>
        </section>

        <section aria-labelledby="schedule">
          <SectionHeading id="schedule" title="Today's schedule" action={<SimulatedTag>Practice system</SimulatedTag>} />
          <div className="mt-3">
            <AgendaList
              label="Today's schedule"
              entries={todays.map((a) => ({
                id: a.id,
                title: `${nameOf(a.customerId)} · ${a.title}`,
                start: a.start,
                end: a.end,
                meta: a.status === 'confirmed' ? 'Confirmed' : a.status === 'requested' ? 'Requested, not booked' : 'Unconfirmed',
                tone: a.status === 'confirmed' ? 'good' : 'warn',
              }))}
            />
          </div>
        </section>
      </div>

      <section aria-labelledby="inquiries">
        <SectionHeading
          id="inquiries"
          title="New inquiries"
          action={
            <Link to="/inquiries" className="text-sm font-medium text-accent underline-offset-2 hover:underline">
              Review
            </Link>
          }
        />
        <ul role="list" className="mt-3 divide-y divide-line">
          {newInquiries.map((i) => (
            <li key={i.id} className="flex items-baseline justify-between gap-4 py-2.5">
              <div>
                <div className="text-sm font-medium text-ink">{i.name}</div>
                <div className="text-xs text-muted">{i.reason}</div>
              </div>
              <span className="font-mono text-[12px] text-muted tabular">{timeFmt.format(new Date(i.receivedAt))}</span>
            </li>
          ))}
          {newInquiries.length === 0 && <li className="py-3 text-sm text-muted">No new inquiries.</li>}
        </ul>
      </section>
    </div>
  );
}

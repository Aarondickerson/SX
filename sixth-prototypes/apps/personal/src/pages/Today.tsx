import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AgendaList, Button, Icon, Input, SectionHeading, TaskList, useAnnouncer, type TaskItem } from '@px/design-system';
import { greeting, isOverdue, isSameDay } from '@px/prototype-data';
import { HUB_ICON } from '../config/nav';
import { records, usePersonal, visibleTo } from '../data/store';
import { usePersonalShell } from '../shell/PersonalShell';

const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

/** Combined Today/Home (P02-D03): what's on today, what to do, and a way to ask Sixth. */
export function TodayPage() {
  const { me, askSixth } = usePersonalShell();
  const { announce } = useAnnouncer();
  const s = usePersonal((x) => x);
  const [ask, setAsk] = useState('');

  const mine = s.records.filter((r) => visibleTo(me.id, r));
  const schedule = mine.filter((r) => (r.type === 'event' || r.type === 'reminder') && r.date && isSameDay(r.date));
  const todo = mine
    .filter((r) => r.type === 'task' && r.date && (isSameDay(r.date) || (isOverdue(r.date) && !r.done)))
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
  const nameOf = (id: string) => s.members.find((m) => m.id === id)?.name.split(' ')[0];

  const items: TaskItem[] = todo.map((r) => ({
    id: r.id,
    title: r.title,
    done: !!r.done,
    status: r.date && isOverdue(r.date) ? { tone: 'bad', label: 'Overdue' } : { tone: 'neutral', label: timeFmt.format(new Date(r.date!)) },
    meta: r.ownerId === me.id ? undefined : `${nameOf(r.ownerId)}’s`,
  }));

  const toggle = (id: string, done: boolean) => {
    const r = records.update(id, { done, stage: done ? 'done' : 'todo' });
    announce(done ? `Done: ${r.title}` : `Reopened: ${r.title}`, { tone: 'good' });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ask.trim()) return;
    askSixth(ask.trim());
    setAsk('');
  };

  const nextIn = (hubId: string) =>
    mine
      .filter((r) => r.hubId === hubId && r.date && !r.done && new Date(r.date).getTime() >= Date.now() - 3600_000)
      .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))[0];

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-10 px-5 pb-24 pt-8 md:px-10 md:pt-12">
      <header>
        <p className="eyebrow">{dateFmt.format(new Date())}</p>
        <h1 className="mt-2 text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink md:text-[40px]">
          {greeting()}, {me.name.split(' ')[0]}.
        </h1>
        <p className="mt-2 text-[15px] text-ink-strong">
          {schedule.length ? `${schedule.length} thing${schedule.length === 1 ? '' : 's'} on today` : 'Nothing scheduled today'}
          {items.filter((i) => !i.done).length ? ` and ${items.filter((i) => !i.done).length} to do.` : '.'}
        </p>
      </header>

      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor="create-with-sixth" className="text-sm font-medium text-ink-strong">
          Create with Sixth
        </label>
        <div className="flex gap-2">
          <Input
            id="create-with-sixth"
            value={ask}
            onChange={(e) => setAsk(e.target.value)}
            placeholder="Remind me to book the dentist tomorrow"
            className="h-12 flex-1 rounded-card text-[15px]"
          />
          <Button type="submit" variant="primary" className="h-12" icon="sparkle" disabled={!ask.trim()}>
            Prepare
          </Button>
        </div>
        <p className="text-xs text-muted">Sixth shows you what it will do first. Nothing is saved until you apply it.</p>
      </form>

      <div className="grid gap-10 md:grid-cols-2">
        <section aria-labelledby="on-today">
          <SectionHeading id="on-today" title="On today" />
          <div className="mt-3">
            <AgendaList
              label="On today"
              emptyText="Nothing on today."
              entries={schedule.map((r) => ({
                id: r.id,
                title: r.title,
                start: r.date!,
                meta: `${s.hubs.find((h) => h.id === r.hubId)?.name}${r.ownerId === me.id ? '' : ` · ${nameOf(r.ownerId)}`}`,
                tone: r.type === 'reminder' ? 'warn' : 'accent',
              }))}
            />
          </div>
        </section>
        <section aria-labelledby="to-do">
          <SectionHeading id="to-do" title="To do" />
          <div className="mt-3">
            {items.length ? <TaskList items={items} onToggle={toggle} label="To do today" /> : <p className="py-3 text-sm text-muted">Nothing due today.</p>}
          </div>
        </section>
      </div>

      <section aria-labelledby="hubs">
        <SectionHeading id="hubs" title="Your Hubs" />
        <ul role="list" className="mt-3 divide-y divide-line border-y border-line">
          {s.hubs.map((h) => {
            const next = nextIn(h.id);
            return (
              <li key={h.id}>
                <Link to={`/hubs/${h.id}`} className="flex min-h-14 items-center gap-4 px-1 py-2 hover:bg-elevated/60">
                  <Icon name={HUB_ICON[h.kind]} size={20} className="text-muted" />
                  <span className="w-28 shrink-0 text-[15px] font-medium text-ink">{h.name}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-muted">{next ? `Next: ${next.title}` : 'Nothing coming up'}</span>
                  <Icon name="chevronRight" size={16} className="text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {s.profile.readiness < 100 && (
        <p className="text-sm text-muted">
          Your setup is {s.profile.readiness}% done.{' '}
          <Link to="/settings" className="font-medium text-accent underline-offset-2 hover:underline">
            Finish setting up
          </Link>
        </p>
      )}
    </div>
  );
}

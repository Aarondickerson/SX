import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AgendaList, Button, ConfirmDialog, Icon, Input, Page, SectionHeading, SimulatedTag, TaskList, useAnnouncer, type TaskItem, Grid, GridItem } from '@px/design-system';
import { greeting, isOverdue, isSameDay } from '@px/prototype-data';
import { HUB_ICON } from '../config/library';
import { followMatches } from '../config/fixtures';
import { useAddMatch } from '../config/follows';
import { approveEdit, declineEdit, editRecordAs, follows, isAdult, kitOf, records, usePersonal, visibleTo } from '../data/store';
import { DEFAULT_KIT, sameKit } from '../brand/brandkit';
import { useMe, usePersonalShell, useVisibleHubs } from '../shell/PersonalShell';
import { describeChanges } from '../hub/recordUi';

const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

/** Combined Today/Home (P02-D03, P04-D04): only actionable widgets, all from the same records. */
export function TodayPage() {
  const { askSixth } = usePersonalShell();
  const me = useMe();
  const { announce } = useAnnouncer();
  const s = usePersonal((x) => x);
  const hubs = useVisibleHubs();
  const [ask, setAsk] = useState('');

  const mine = s.records.filter((r) => visibleTo(me.id, r, s.hubs) && !r.pendingApproval);
  const schedule = mine.filter((r) => (r.type === 'event' || r.type === 'reminder') && r.date && isSameDay(r.date)).sort((a, b) => a.date!.localeCompare(b.date!));
  const todo = mine
    .filter((r) => (r.type === 'task' || r.type === 'habit' || r.type === 'milestone') && r.date && (isSameDay(r.date) || (isOverdue(r.date) && !r.done)) && (!r.assigneeId || r.assigneeId === me.id))
    .sort((a, b) => a.date!.localeCompare(b.date!));
  const nameOf = (id?: string) => s.members.find((m) => m.id === id)?.name.split(' ')[0];
  const soon = Date.now() + 8 * 86_400_000;
  const renewals = mine.filter((r) => r.type === 'bill' && r.date && new Date(r.date).getTime() <= soon && new Date(r.date).getTime() >= Date.now() - 86_400_000);
  const inMyHub = (r: (typeof s.records)[number]) => !!s.hubs.find((h) => h.id === r.hubId && (h.ownerId === me.id || h.memberIds.includes(me.id)));
  const pending = isAdult(me) ? s.records.filter((r) => (r.pendingApproval || r.pendingEdit) && inMyHub(r)) : [];
  const addMatch = useAddMatch(me.id);
  const [declining, setDeclining] = useState<string | null>(null);
  const myFollows = s.follows.filter((f) => f.ownerId === me.id && f.status === 'active');
  const matches = followMatches().filter((m) => myFollows.some((f) => f.kind === m.kind && !f.dismissed.includes(m.id) && !f.added.includes(m.id)));

  const setup = [
    { key: 'hub', label: 'Create your first Hubs', done: s.hubs.some((h) => h.ownerId === me.id), to: '/library' },
    { key: 'brand', label: 'Pick colours for your space', done: !sameKit(kitOf(s, me.id), DEFAULT_KIT), to: '/brand' },
    { key: 'people', label: 'Invite your household', done: s.members.length > 1, to: '/people' },
    { key: 'import', label: 'Import a schedule', done: s.records.some((r) => r.source === 'import_simulated'), to: '/import' },
    { key: 'follow', label: 'Follow something you care about', done: s.follows.some((f) => f.ownerId === me.id), to: '/follows' },
  ];
  const setupDone = setup.filter((x) => x.done).length;

  const items: TaskItem[] = todo.map((r) => ({
    id: r.id,
    title: r.title,
    done: !!r.done,
    status: r.date && isOverdue(r.date) && !r.done ? { tone: 'bad', label: 'Overdue' } : { tone: 'neutral', label: timeFmt.format(new Date(r.date!)) },
    meta: [s.hubs.find((h) => h.id === r.hubId)?.name, r.ownerId !== me.id ? `from ${nameOf(r.ownerId)}` : undefined].filter(Boolean).join(' · '),
  }));

  const toggle = (id: string, done: boolean) => {
    const r = s.records.find((x) => x.id === id);
    if (!r) return;
    const out = editRecordAs(me, r, { done, stage: done ? 'done' : 'todo' });
    announce(out === 'held' ? `Sent to an adult to approve: ${r.title}` : done ? `Done: ${r.title}` : `Reopened: ${r.title}`, { tone: 'good' });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ask.trim()) return;
    askSixth(ask.trim());
    setAsk('');
  };

  const nextIn = (hubId: string) =>
    mine.filter((r) => r.hubId === hubId && r.date && !r.done && new Date(r.date).getTime() >= Date.now() - 3600_000).sort((a, b) => a.date!.localeCompare(b.date!))[0];

  const openCount = items.filter((i) => !i.done).length;

  return (
    <Page>
      <header>
        <p className="eyebrow">{dateFmt.format(new Date())}</p>
        <h1 className="mt-2 text-h1 text-ink">
          {greeting()}, {me.name.split(' ')[0]}.
        </h1>
        <p className="mt-2 text-body text-ink-strong">
          {schedule.length ? `${schedule.length} thing${schedule.length === 1 ? '' : 's'} on today` : 'Nothing scheduled today'}
          {openCount ? ` and ${openCount} to do.` : '.'}
        </p>
      </header>

      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor="create-with-sixth" className="text-sm font-medium text-ink-strong">
          Create with Sixth
        </label>
        <div className="flex gap-2">
          <Input id="create-with-sixth" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Read the school newsletter and add the dates" className="flex-1 rounded-card text-body" />
          <Button type="submit" variant="primary" icon="sparkle" disabled={!ask.trim()}>
            Prepare
          </Button>
        </div>
        <p className="text-xs text-muted">
          {s.sim.outage ? 'Sixth is offline (simulated outage). Everything you do by hand still works.' : 'Sixth shows you what it will do first. Nothing is saved until you apply it.'}
        </p>
      </form>

      {setupDone < setup.length && (
        <section aria-labelledby="setup-h" className="rounded-card border border-line bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 id="setup-h" className="text-body font-semibold text-ink">
              Finish setting up
            </h2>
            <span className="text-xs text-muted">
              {setupDone} of {setup.length} done
            </span>
          </div>
          <div role="progressbar" aria-label="Setup completion" aria-valuemin={0} aria-valuemax={setup.length} aria-valuenow={setupDone} className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
            <div className="h-full rounded-full bg-accent" style={{ width: `${(setupDone / setup.length) * 100}%` }} />
          </div>
          <ul role="list" className="mt-3 grid gap-1 sm:grid-cols-2">
            {setup.map((x) => (
              <li key={x.key}>
                {x.done ? (
                  <span className="flex min-h-control-sm items-center gap-2 text-caption text-muted">
                    <Icon name="check" size={15} className="text-good-text" />
                    <s>{x.label}</s>
                  </span>
                ) : (
                  <Link to={x.to} className="flex min-h-control-sm items-center gap-2 rounded-control text-caption font-medium text-accent hover:underline">
                    <Icon name="chevronRight" size={15} />
                    {x.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {pending.length > 0 && (
        <section aria-labelledby="approve-h">
          <SectionHeading id="approve-h" title="Needs your OK" eyebrow="From a simulated child account" />
          <ul role="list" className="mt-3 flex flex-col gap-2">
            {pending.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-input border border-line bg-surface px-3 py-3">
                <span className="min-w-0 flex-1 text-sm text-ink">
                  {r.title}{' '}
                  <span className="text-xs text-muted">
                    · {r.pendingEdit ? `${nameOf(r.pendingEdit.by)} wants to change this: ${describeChanges(r, r.pendingEdit.changes)}` : `${nameOf(r.ownerId)} added this`}
                  </span>
                </span>
                <Button size="sm" variant="quiet" onClick={() => (r.pendingEdit ? (declineEdit(r), announce(`Change declined: ${r.title}`)) : setDeclining(r.id))}>
                  Decline
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    if (r.pendingEdit) approveEdit(r);
                    else records.update(r.id, { pendingApproval: false });
                    announce(`Approved: ${r.title}`, { tone: 'good' });
                  }}
                >
                  Approve
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Grid>
        <GridItem span={{ md: 8, lg: 6 }}>
          <section aria-labelledby="today-schedule">
            <SectionHeading id="today-schedule" title="Today" />
            <div className="mt-3">
              <AgendaList
                label="Today’s schedule"
                entries={schedule.map((r) => ({ id: r.id, title: r.title, start: r.date!, meta: [s.hubs.find((h) => h.id === r.hubId)?.name, r.assigneeId ? nameOf(r.assigneeId) : undefined].filter(Boolean).join(' · '), tone: r.type === 'reminder' ? 'warn' : 'neutral' }))}
                emptyText="Nothing on the calendar today."
              />
            </div>
          </section>
        </GridItem>
        <GridItem span={{ md: 8, lg: 6 }}>
          <section aria-labelledby="today-todo">
            <SectionHeading id="today-todo" title="To do" />
            <div className="mt-3">
              {items.length ? <TaskList label="To do today" items={items} onToggle={toggle} /> : <p className="py-4 text-sm text-muted">You’re clear for today.</p>}
            </div>
          </section>
        </GridItem>
      </Grid>

      {renewals.length > 0 && (
        <section aria-labelledby="renew-h">
          <SectionHeading id="renew-h" title="Renewing soon" />
          <ul role="list" className="mt-3 flex flex-col gap-2">
            {renewals.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-input border border-line bg-surface px-3 py-3">
                <Icon name="inbox" size={18} className="text-muted" />
                <span className="min-w-0 flex-1 text-sm text-ink">
                  {r.title}
                  {r.amount ? ` · $${r.amount.toFixed(2)}` : ''} <span className="text-xs text-muted">renews {dayFmt.format(new Date(r.date!))}</span>
                </span>
                {r.remindDaysBefore ? (
                  <span className="text-xs text-good-text">Reminder set {r.remindDaysBefore} days before</span>
                ) : (
                  <Button size="sm" icon="bell" onClick={() => askSixth(`Remind me 3 days before ${r.title} renews`)}>
                    Remind me before
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {matches.length > 0 && (
        <section aria-labelledby="match-h">
          <SectionHeading id="match-h" title="From your Follows" action={<Link to="/follows" className="inline-flex min-h-control-sm items-center text-sm font-medium text-accent hover:underline">All matches</Link>} />
          <ul role="list" className="mt-3 flex flex-col gap-2">
            {matches.slice(0, 3).map((m) => {
              const f = myFollows.find((x) => x.kind === m.kind)!;
              return (
                <li key={m.id} className="flex flex-wrap items-center gap-3 rounded-input border border-line bg-surface px-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-ink">{m.title}</span>
                    <span className="block text-xs text-muted">
                      {dayFmt.format(new Date(m.date))} · {m.where} · from {m.source}
                    </span>
                  </span>
                  <SimulatedTag />
                  <Button size="sm" variant="quiet" onClick={() => follows.update(f.id, { dismissed: [...f.dismissed, m.id] })}>
                    Not interested
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => addMatch.add(f, m)}
                  >
                    Add to calendar
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {addMatch.dialog}
      <ConfirmDialog
        open={!!declining}
        title="Decline this addition?"
        description="Removes the record the simulated child added. They can add it again."
        confirmLabel="Decline and remove"
        tone="danger"
        onCancel={() => setDeclining(null)}
        onConfirm={() => {
          const r = s.records.find((x) => x.id === declining);
          if (r) { records.remove(r.id); announce(`Declined: ${r.title}`); }
          setDeclining(null);
        }}
      />

      <section aria-labelledby="today-hubs">
        <SectionHeading id="today-hubs" title="Your Hubs" action={<Link to="/library" className="inline-flex min-h-control-sm items-center text-sm font-medium text-accent hover:underline">Add or change</Link>} />
        {hubs.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No Hubs yet. <Link to="/library" className="text-accent underline">Create one from the Library</Link>.
          </p>
        ) : (
          <ul role="list" className="mt-3 grid gap-3 sm:grid-cols-2">
            {hubs.map((h) => {
              const next = nextIn(h.id);
              return (
                <li key={h.id}>
                  <Link to={`/hubs/${h.id}`} className="flex min-h-20 items-start gap-3 rounded-card border border-line bg-surface p-4 transition-colors duration-quick hover:border-line-strong">
                    <Icon name={HUB_ICON[h.template]} size={20} className="mt-1 text-accent" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-body font-semibold text-ink">{h.name}</span>
                      <span className="mt-1 block truncate text-caption text-muted">
                        {next ? `Next: ${next.title} · ${dayFmt.format(new Date(next.date!))}` : 'Nothing coming up'}
                      </span>
                    </span>
                    {h.context === 'household' && <span className="text-micro text-muted">Shared</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Page>
  );
}

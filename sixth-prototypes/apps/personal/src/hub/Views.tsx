import { useMemo, useState } from 'react';
import { AgendaList, Checkbox, Icon, IconButton, MonthGrid, cn, dayKey } from '@px/design-system';
import { isOverdue } from '@px/prototype-data';
import { editRecordAs, usePersonal } from '../data/store';
import type { Hub, LifeRecord, Member } from '../data/types';
import { CHECKABLE, TYPE_ICON, TYPE_LABEL, dayFmt, whenLabel } from './recordUi';

interface ViewProps {
  hub: Hub;
  me: Member;
  items: LifeRecord[];
  onOpen: (id: string) => void;
  onToggle: (r: LifeRecord, done: boolean) => void;
}

function useNames() {
  const list = usePersonal((s) => s.members);
  return (id?: string) => list.find((m) => m.id === id)?.name.split(' ')[0];
}

function Meta({ r, me }: { r: LifeRecord; me: Member }) {
  const name = useNames();
  const bits = [TYPE_LABEL[r.type], whenLabel(r)];
  if (r.amount !== undefined) bits.push(`$${r.amount.toFixed(2)}`);
  if (r.type === 'collection') bits.push(`${(r.entries ?? []).filter((x) => x.done).length} of ${(r.entries ?? []).length} ticked`);
  if (r.attachments?.length) bits.push(`${r.attachments.length} file${r.attachments.length === 1 ? '' : 's'}`);
  if (r.assigneeId) bits.push(name(r.assigneeId) ?? '');
  if (r.ownerId !== me.id) bits.push(`from ${name(r.ownerId)}`);
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
      {bits.filter(Boolean).join(' · ')}
      {r.private && (
        <span className="inline-flex items-center gap-0.5">
          · <Icon name="lock" size={12} /> Private
        </span>
      )}
      {r.pendingApproval && <span className="text-warn-text">· Waiting for approval</span>}
      {r.pendingEdit && <span className="text-warn-text">· Change waiting for approval</span>}
      {r.recurrence && r.recurrence !== 'none' && <span>· repeats {r.recurrence}</span>}
    </span>
  );
}

export function ListView({ items, me, onOpen, onToggle }: ViewProps) {
  if (!items.length) return null;
  return (
    <ul role="list" aria-label="Records" className="divide-y divide-line rounded-card border border-line bg-surface">
      {items.map((r) => {
        const overdue = r.date && !r.done && CHECKABLE.includes(r.type) && isOverdue(r.date);
        return (
          <li key={r.id} className="flex items-center gap-2 px-3 py-1.5">
            {CHECKABLE.includes(r.type) ? (
              <Checkbox checked={!!r.done} onChange={(v) => onToggle(r, v)} label={`Mark ${r.title} ${r.done ? 'not done' : 'done'}`} hideLabel />
            ) : (
              <span className="flex h-11 w-6 items-center justify-center">
                <Icon name={TYPE_ICON[r.type]} size={16} className="text-muted" />
              </span>
            )}
            <button type="button" onClick={() => onOpen(r.id)} className="min-w-0 flex-1 rounded-control py-1.5 text-left">
              <span className={cn('block truncate text-[14px]', r.done ? 'text-muted line-through' : 'text-ink')}>{r.title}</span>
              <Meta r={r} me={me} />
            </button>
            {overdue && <span className="text-xs font-medium text-bad-text">Overdue</span>}
          </li>
        );
      })}
    </ul>
  );
}

const STAGES: { key: NonNullable<LifeRecord['stage']>; label: string }[] = [
  { key: 'todo', label: 'To do' },
  { key: 'doing', label: 'In progress' },
  { key: 'done', label: 'Done' },
];

export function BoardView({ items, me, onOpen }: ViewProps) {
  const move = (r: LifeRecord, dir: -1 | 1) => {
    const i = STAGES.findIndex((s) => s.key === (r.stage ?? 'todo'));
    const next = STAGES[Math.min(2, Math.max(0, i + dir))].key;
    editRecordAs(me, r, { stage: next, done: next === 'done' });
  };
  return (
    <div className="grid gap-3 md:grid-cols-3" role="region" aria-label="Board">
      {STAGES.map((st, col) => {
        const list = items.filter((r) => (r.stage ?? (r.done ? 'done' : 'todo')) === st.key);
        return (
          <section key={st.key} aria-label={st.label} className="flex flex-col gap-2 rounded-card bg-elevated p-2.5">
            <h3 className="flex items-center justify-between px-1 text-[13px] font-semibold text-ink-strong">
              {st.label} <span className="font-mono text-xs text-muted tabular">{list.length}</span>
            </h3>
            {list.length === 0 && <p className="px-1 py-3 text-xs text-muted">Nothing here.</p>}
            {list.map((r) => (
              <article key={r.id} className="rounded-input border border-line bg-surface p-2.5">
                <button type="button" onClick={() => onOpen(r.id)} className="block w-full rounded-control text-left">
                  <span className="block text-[13.5px] font-medium text-ink">{r.title}</span>
                  <Meta r={r} me={me} />
                </button>
                <div className="mt-1 flex justify-end gap-1">
                  <IconButton icon="chevronLeft" label={`Move ${r.title} to ${STAGES[col - 1]?.label ?? ''}`} disabled={col === 0} onClick={() => move(r, -1)} />
                  <IconButton icon="chevronRight" label={`Move ${r.title} to ${STAGES[col + 1]?.label ?? ''}`} disabled={col === 2} onClick={() => move(r, 1)} />
                </div>
              </article>
            ))}
          </section>
        );
      })}
    </div>
  );
}

export function CalendarView({ items, me, onOpen }: ViewProps) {
  const dated = items.filter((r) => r.date);
  const [month, setMonth] = useState(() => {
    const first = dated.map((r) => r.date!).sort().find((d) => new Date(d).getTime() >= Date.now() - 86_400_000);
    return first ? new Date(first) : new Date();
  });
  const [selected, setSelected] = useState(dayKey(new Date()));
  const entries = useMemo(() => dated.map((r) => ({ id: r.id, title: r.title, start: r.date! })), [dated]);
  const onDay = dated.filter((r) => dayKey(new Date(r.date!)) === selected);
  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <div className="rounded-card border border-line bg-surface p-3">
        <MonthGrid month={month} entries={entries} selected={selected} onSelect={setSelected} onMonthChange={setMonth} />
      </div>
      <section aria-label="Selected day" className="flex flex-col gap-2">
        <h3 className="text-[14px] font-semibold text-ink">{dayFmt.format(new Date(`${selected}T12:00:00`))}</h3>
        {onDay.length === 0 ? (
          <p className="text-sm text-muted">Nothing on this day.</p>
        ) : (
          <ul role="list" className="flex flex-col gap-1.5">
            {onDay.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => onOpen(r.id)} className="w-full rounded-input border border-line bg-surface px-3 py-2 text-left hover:border-line-strong">
                  <span className="block text-[14px] text-ink">{r.title}</span>
                  <Meta r={r} me={me} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {items.length > dated.length && <p className="text-xs text-muted">{items.length - dated.length} without a date aren’t shown on the calendar.</p>}
      </section>
    </div>
  );
}

export function AgendaView({ items, onOpen }: ViewProps) {
  const name = useNames();
  const upcoming = items.filter((r) => r.date && !r.done && new Date(r.date).getTime() >= Date.now() - 86_400_000);
  const undated = items.filter((r) => !r.date && !r.done);
  return (
    <div className="flex flex-col gap-4">
      <AgendaList
        label="Upcoming"
        onOpen={onOpen}
        entries={upcoming.map((r) => ({ id: r.id, title: r.title, start: r.date!, meta: [TYPE_LABEL[r.type], r.assigneeId ? name(r.assigneeId) : undefined].filter(Boolean).join(' · '), tone: r.type === 'reminder' || r.type === 'bill' ? 'warn' : r.type === 'goal' ? 'accent' : 'neutral' }))}
        emptyText="Nothing coming up."
      />
      {undated.length > 0 && (
        <section aria-label="No date">
          <h3 className="text-[13px] font-semibold text-ink-strong">No date</h3>
          <ul role="list" className="mt-1">
            {undated.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => onOpen(r.id)} className="min-h-10 w-full rounded-control text-left text-[14px] text-ink hover:underline">
                  {r.title}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Widget({ title, children, label }: { title: string; children: React.ReactNode; label?: string }) {
  return (
    <section aria-label={label ?? title} className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4">
      <h3 className="eyebrow">{title}</h3>
      {children}
    </section>
  );
}

export function WidgetView({ items, onOpen, onToggle }: ViewProps) {
  const open = items.filter((r) => CHECKABLE.includes(r.type) && !r.done);
  const next = items.filter((r) => r.date && !r.done && (r.type === 'event' || r.type === 'reminder') && new Date(r.date).getTime() >= Date.now()).sort((a, b) => a.date!.localeCompare(b.date!))[0];
  const goals = items.filter((r) => r.type === 'goal');
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  const spend = items.filter((r) => r.type === 'expense' && r.date && new Date(r.date).getTime() >= monthStart);
  const byCat = spend.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.category ?? 'Other']: (acc[r.category ?? 'Other'] ?? 0) + (r.amount ?? 0) }), {});
  const total = Object.values(byCat).reduce((a, b) => a + b, 0);
  const bills = items.filter((r) => r.type === 'bill' && r.date).sort((a, b) => a.date!.localeCompare(b.date!));
  const journal = items.filter((r) => r.type === 'journal').length;
  return (
    <div className="grid gap-3 sm:grid-cols-2" role="region" aria-label="Widgets">
      <Widget title="Open">
        <p className="text-[28px] font-semibold leading-none text-ink tabular">{open.length}</p>
        {open.slice(0, 3).map((r) => (
          <Checkbox key={r.id} checked={false} onChange={(v) => onToggle(r, v)} label={r.title} />
        ))}
      </Widget>
      <Widget title="Next up">
        {next ? (
          <button type="button" onClick={() => onOpen(next.id)} className="rounded-control text-left">
            <span className="block text-[15px] font-medium text-ink">{next.title}</span>
            <span className="text-xs text-muted">{whenLabel(next)}</span>
          </button>
        ) : (
          <p className="text-sm text-muted">Nothing scheduled.</p>
        )}
      </Widget>
      {goals.map((g) => (
        <Widget key={g.id} title="Goal" label={`Goal ${g.title}`}>
          <button type="button" onClick={() => onOpen(g.id)} className="rounded-control text-left text-[15px] font-medium text-ink">
            {g.title}
          </button>
          <div role="progressbar" aria-label={`${g.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={g.progress ?? 0} className="h-2 overflow-hidden rounded-full bg-elevated">
            <div className="h-full rounded-full bg-highlight" style={{ width: `${g.progress ?? 0}%` }} />
          </div>
          <span className="text-xs text-muted">
            {g.progress ?? 0}% · by {whenLabel(g)} · {items.filter((m) => m.parentId === g.id && m.done).length}/{items.filter((m) => m.parentId === g.id).length} milestones
          </span>
        </Widget>
      ))}
      {spend.length > 0 && (
        <Widget title="Spent this month">
          <p className="text-[28px] font-semibold leading-none text-ink tabular">${total.toFixed(2)}</p>
          <ul className="text-[13px] text-ink-strong">
            {Object.entries(byCat).map(([c, v]) => (
              <li key={c} className="flex justify-between">
                <span>{c}</span>
                <span className="font-mono tabular">${v.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </Widget>
      )}
      {bills.length > 0 && (
        <Widget title="Renewals">
          <ul className="flex flex-col gap-1 text-[13px]">
            {bills.map((b) => (
              <li key={b.id}>
                <button type="button" onClick={() => onOpen(b.id)} className="flex w-full justify-between gap-2 rounded-control text-left">
                  <span className="text-ink">{b.title}</span>
                  <span className="text-muted">
                    {whenLabel(b)}
                    {b.remindDaysBefore ? ' · reminder on' : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Widget>
      )}
      {journal > 0 && (
        <Widget title="Journal">
          <p className="text-sm text-ink">{journal} entries · private to you</p>
        </Widget>
      )}
    </div>
  );
}

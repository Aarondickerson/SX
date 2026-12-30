import { useMemo, type ReactNode } from 'react';
import { cn } from './cn';
import { Checkbox, Status, type Tone } from './primitives';
import { Icon } from './icons';

/* Shared calendar and task components. Data-agnostic: each app maps its own records in. */

export interface TaskItem {
  id: string;
  title: string;
  done: boolean;
  meta?: string;
  /** Short words for the status, e.g. "Overdue", "Due today". */
  status?: { tone: Tone; label: string };
  owner?: string;
}

export function TaskList({
  items,
  onToggle,
  onOpen,
  label,
  actions,
}: {
  items: TaskItem[];
  onToggle: (id: string, done: boolean) => void;
  onOpen?: (id: string) => void;
  label: string;
  actions?: (item: TaskItem) => ReactNode;
}) {
  return (
    <ul role="list" aria-label={label} className="divide-y divide-line">
      {items.map((t) => (
        <li key={t.id} className="flex items-center gap-3 py-1.5">
          <Checkbox checked={t.done} onChange={(v) => onToggle(t.id, v)} label={`Mark "${t.title}" ${t.done ? 'not done' : 'done'}`} hideLabel />
          <div className="min-w-0 flex-1">
            {onOpen ? (
              <button
                type="button"
                onClick={() => onOpen(t.id)}
                className={cn('block min-h-6 max-w-full truncate max-md:min-h-control-sm text-left text-sm font-medium leading-6 hover:underline', t.done ? 'text-muted line-through' : 'text-ink')}
              >
                {t.title}
              </button>
            ) : (
              <div className={cn('truncate text-sm font-medium', t.done ? 'text-muted line-through' : 'text-ink')}>{t.title}</div>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
              {t.status && !t.done && <Status tone={t.status.tone}>{t.status.label}</Status>}
              {t.meta && <span className="text-xs text-muted">{t.meta}</span>}
            </div>
          </div>
          {actions?.(t)}
        </li>
      ))}
    </ul>
  );
}

export interface AgendaEntry {
  id: string;
  title: string;
  start: string; // ISO
  end?: string;
  allDay?: boolean;
  meta?: string;
  tone?: Tone;
  simulated?: boolean;
}

const toneFill: Record<Tone, string> = { neutral: 'bg-muted', accent: 'bg-accent', good: 'bg-good', warn: 'bg-warn', bad: 'bg-bad' };

const timeFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Agenda grouped by day; times in tabular mono so they align (BG-P3). */
export function AgendaList({ entries, label, onOpen, emptyText = 'Nothing scheduled.' }: { entries: AgendaEntry[]; label: string; onOpen?: (id: string) => void; emptyText?: string }) {
  const groups = useMemo(() => {
    const sorted = [...entries].sort((a, b) => a.start.localeCompare(b.start));
    const map = new Map<string, AgendaEntry[]>();
    for (const e of sorted) {
      const k = dayKey(new Date(e.start));
      map.set(k, [...(map.get(k) ?? []), e]);
    }
    return Array.from(map.entries());
  }, [entries]);

  if (entries.length === 0) return <p className="py-3 text-sm text-muted">{emptyText}</p>;

  return (
    <div aria-label={label} role="region" className="flex flex-col gap-4">
      {groups.map(([k, list]) => (
        <section key={k} aria-label={dayFmt.format(new Date(list[0].start))}>
          <h3 className="eyebrow mb-1.5">{dayFmt.format(new Date(list[0].start))}</h3>
          <ul role="list" className="flex flex-col">
            {list.map((e) => (
              <li key={e.id} className="flex items-baseline gap-4 border-t border-line py-2 first:border-t-0">
                <span className="w-[68px] shrink-0 font-mono text-[12.5px] text-muted tabular">
                  {e.allDay ? 'All day' : timeFmt.format(new Date(e.start))}
                </span>
                <div className="min-w-0 flex-1">
                  {onOpen ? (
                    <button type="button" onClick={() => onOpen(e.id)} className="block min-h-6 w-full text-left text-sm font-medium leading-6 text-ink hover:underline max-md:min-h-11">
                      {e.title}
                    </button>
                  ) : (
                    <div className="text-sm font-medium text-ink">{e.title}</div>
                  )}
                  {e.meta && <div className="text-xs text-muted">{e.meta}</div>}
                </div>
                {e.tone && e.tone !== 'neutral' && <span className={cn('h-2 w-2 shrink-0 self-center rounded-full', toneFill[e.tone])} aria-hidden="true" />}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Month grid. Days with entries show a count; selecting a day calls onSelect. */
export function MonthGrid({
  month,
  entries,
  selected,
  onSelect,
  onMonthChange,
}: {
  month: Date;
  entries: AgendaEntry[];
  selected?: string;
  onSelect: (dayKey: string) => void;
  onMonthChange: (next: Date) => void;
}) {
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of entries) {
      const k = dayKey(new Date(e.start));
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [entries]);

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - ((first.getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
  const title = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(first);
  const todayKey = dayKey(new Date());

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <div className="flex gap-1">
          <button type="button" aria-label="Previous month" className="inline-flex h-control-sm w-control-sm items-center justify-center rounded-control hover:bg-elevated" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
            <Icon name="chevronLeft" size={16} />
          </button>
          <button type="button" aria-label="Next month" className="inline-flex h-control-sm w-control-sm items-center justify-center rounded-control hover:bg-elevated" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
      </div>
      <div role="grid" aria-label={title} className="grid grid-cols-7 gap-px overflow-hidden rounded-input border border-line bg-line">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div key={d} role="columnheader" className="bg-elevated py-1 text-center font-mono text-[10.5px] uppercase text-muted">
            {d}
          </div>
        ))}
        {days.map((d) => {
          const k = dayKey(d);
          const n = counts.get(k) ?? 0;
          const inMonth = d.getMonth() === month.getMonth();
          return (
            <button
              key={k}
              type="button"
              role="gridcell"
              aria-selected={selected === k}
              aria-label={`${dayFmt.format(d)}${n ? `, ${n} item${n > 1 ? 's' : ''}` : ''}`}
              onClick={() => onSelect(k)}
              className={cn(
                'flex h-14 flex-col items-start bg-surface p-1.5 text-left text-xs transition-colors hover:bg-elevated',
                !inMonth && 'text-muted',
                selected === k && 'bg-accent-subtle',
              )}
            >
              <span className={cn('font-mono tabular', k === todayKey && 'rounded bg-accent-solid px-1 text-accent-on')}>{d.getDate()}</span>
              {n > 0 && <span className="mt-auto text-[10.5px] text-accent">{n} item{n > 1 ? 's' : ''}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

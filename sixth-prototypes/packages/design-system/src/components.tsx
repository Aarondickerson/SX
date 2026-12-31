import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from './cn';
import { type IconName } from './icons';
import { IconButton, Segmented } from './primitives';
import { SimulatedTag } from './states';
import { toTriplet } from './contrast';

/* ─── Tabs (consolidated from Business components/Tabs.tsx) ─────────────── */

/** WAI-ARIA tabs: arrow keys move between tabs, Home/End jump; 3 px active indicator. */
export function Tabs<T extends string>({ value, onChange, tabs, label, idBase }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: string; count?: number }[]; label: string; idBase: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = tabs.length;
    const next = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    onChange(tabs[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t, i) => {
        const on = t.value === value;
        return (
          <button
            key={t.value}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="tab"
            id={`${idBase}-tab-${t.value}`}
            aria-selected={on}
            aria-controls={`${idBase}-panel-${t.value}`}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              '-mb-px inline-flex min-h-control items-center gap-2 whitespace-nowrap border-b-[3px] px-3 text-sm transition-colors duration-quick',
              on ? 'border-accent font-medium text-ink' : 'border-transparent text-ink-strong hover:text-ink',
            )}
          >
            {t.label}
            {t.count !== undefined && <span className="font-mono text-micro text-muted tabular">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ idBase, value, children }: { idBase: string; value: string; children: ReactNode }) {
  return (
    <div role="tabpanel" id={`${idBase}-panel-${value}`} aria-labelledby={`${idBase}-tab-${value}`} tabIndex={0} className="pt-component outline-none">
      {children}
    </div>
  );
}

/* ─── Filter chips (consolidated from Business FilterBar) ───────────────── */

/** One active filter as a radio group; every chip at the small control height. */
export function FilterChips<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex min-h-control-sm items-center gap-2 rounded-full border px-3 text-caption transition-colors duration-quick',
            value === o.value ? 'border-accent bg-accent-subtle font-medium text-ink' : 'border-line text-ink-strong hover:bg-elevated',
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="font-mono text-micro text-muted tabular">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ─── View switcher ─────────────────────────────────────────────────────── */

export type ViewKind = 'list' | 'board' | 'calendar' | 'agenda' | 'table';
const VIEW_ICON: Record<ViewKind, IconName> = { list: 'list', board: 'board', calendar: 'calendar', agenda: 'agenda', table: 'list' };
const VIEW_LABEL: Record<ViewKind, string> = { list: 'List', board: 'Board', calendar: 'Calendar', agenda: 'Agenda', table: 'Table' };

/** Switches between the registered view kinds. Built on Segmented so it looks and behaves the same everywhere. */
export function ViewSwitcher<T extends ViewKind>({ value, onChange, views, label = 'View' }: { value: T; onChange: (v: T) => void; views: T[]; label?: string }) {
  return <Segmented label={label} value={value} onChange={onChange} options={views.map((v) => ({ value: v, label: VIEW_LABEL[v], icon: VIEW_ICON[v] }))} />;
}

/* ─── Data table ────────────────────────────────────────────────────────── */

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'start' | 'end';
  /** Secondary columns hide first when the table's container is narrow. */
  priority?: 'primary' | 'secondary';
}

/**
 * Accessible table with density-driven row height. Wide content scrolls inside
 * a labelled, focusable region so the page itself never overflows.
 */
export function DataTable<T>({ caption, columns, rows, rowKey, empty = 'Nothing here yet.', onRowOpen }: { caption: string; columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string; empty?: ReactNode; onRowOpen?: (row: T) => void }) {
  return (
    <div className="sx-container">
      <div role="region" aria-label={caption} tabIndex={0} className="max-w-full overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line">
              {columns.map((c) => (
                <th key={c.key} scope="col" data-priority={c.priority ?? 'primary'} className={cn('sx-cell h-row px-3 text-caption font-medium text-muted', c.align === 'end' ? 'text-right' : 'text-left')}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-3 py-6 text-center text-muted">
                  {empty}
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={rowKey(r)} className={cn('border-b border-line last:border-0', onRowOpen && 'cursor-pointer hover:bg-elevated')} onClick={onRowOpen ? () => onRowOpen(r) : undefined}>
                  {columns.map((c) => (
                    <td key={c.key} data-priority={c.priority ?? 'primary'} className={cn('sx-cell h-row px-3 text-ink', c.align === 'end' && 'text-right tabular')}>
                      {c.cell(r)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─── Notifications (consolidated from both shells) ─────────────────────── */

export interface NotificationItem {
  id: string;
  title: string;
  body?: string;
  read: boolean;
  createdAt: string;
}

const notifTime = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/**
 * Bell button + popover list. Data and persistence stay in each app: pass the
 * visible list and the two handlers. In-app only; nothing is ever "sent".
 */
export function NotificationsButton({
  items,
  onOpenItem,
  onMarkAllRead,
  footer,
  emptyText = 'You’re all caught up.',
}: {
  items: NotificationItem[];
  onOpenItem: (item: NotificationItem) => void;
  onMarkAllRead: () => void;
  footer?: ReactNode;
  emptyText?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const unread = items.filter((n) => !n.read).length;
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      bell.current?.focus();
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <IconButton ref={bell} icon="bell" label={unread ? `Notifications, ${unread} unread` : 'Notifications'} badge={unread || undefined} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)} />
      {open && (
        <div role="region" aria-label="Notifications" className="absolute right-0 top-12 z-50 w-[min(340px,calc(100vw-24px))] rounded-card border border-line bg-surface shadow-pop">
          <div className="flex items-center justify-between border-b border-line px-4 py-2">
            <span className="text-sm font-semibold text-ink">Notifications</span>
            <div className="flex items-center gap-2">
              <SimulatedTag>In-app only</SimulatedTag>
              {unread > 0 && (
                <button type="button" className="min-h-control-sm text-caption font-medium text-accent underline-offset-2 hover:underline" onClick={onMarkAllRead}>
                  Mark all read
                </button>
              )}
            </div>
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">{emptyText}</p>
          ) : (
            <ul role="list" className="max-h-80 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id} className="border-b border-line last:border-0">
                  <button
                    type="button"
                    className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-elevated"
                    onClick={() => {
                      setOpen(false);
                      onOpenItem(n);
                    }}
                  >
                    <span aria-hidden="true" className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent')} />
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-sm', n.read ? 'text-ink-strong' : 'font-medium text-ink')}>
                        {n.title}
                        {!n.read && <span className="sr-only"> (unread)</span>}
                      </span>
                      {n.body && <span className="block text-caption text-muted">{n.body}</span>}
                    </span>
                    <span className="shrink-0 font-mono text-micro text-muted tabular">{notifTime.format(new Date(n.createdAt))}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {footer && <div className="border-t border-line px-4 py-2 text-caption text-muted">{footer}</div>}
        </div>
      )}
    </div>
  );
}

/* ─── Board ─────────────────────────────────────────────────────────────── */

export interface BoardColumn<T> {
  key: string;
  title: string;
  items: T[];
}

/**
 * Column board. Cards move with an explicit control the caller renders (a
 * "Move to" select or buttons), never drag alone, so it works by keyboard.
 * Columns stack under 600 px of container and scroll horizontally above.
 */
export function Board<T>({ columns, renderItem, itemKey, label, emptyText = 'Nothing here.' }: { columns: BoardColumn<T>[]; renderItem: (item: T, column: BoardColumn<T>) => ReactNode; itemKey: (item: T) => string; label: string; emptyText?: string }) {
  return (
    <div className="sx-container">
      <div role="region" aria-label={label} tabIndex={0} className="sx-board">
        {columns.map((c) => (
          <section key={c.key} aria-label={`${c.title}, ${c.items.length}`} className="flex min-w-0 flex-col gap-2 rounded-card bg-elevated p-3">
            <h3 className="flex items-center justify-between text-caption font-semibold text-ink">
              {c.title}
              <span className="font-mono text-micro text-muted tabular">{c.items.length}</span>
            </h3>
            {c.items.length === 0 ? (
              <p className="text-caption text-muted">{emptyText}</p>
            ) : (
              <ul role="list" className="flex flex-col gap-2">
                {c.items.map((it) => (
                  <li key={itemKey(it)}>{renderItem(it, c)}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

/* ─── Accent scope (consolidates TenantTheme and BrandKitStyle colour) ──── */

export interface AccentSet {
  accent: string;
  solid: string;
  hover: string;
  subtle: string;
  /** Dark-theme values; the light values are used when omitted. */
  dark?: Omit<AccentSet, 'dark'>;
}

/**
 * Only the accent group is skinnable. Ink, surfaces, severity and the Sixth
 * dot never change, whoever sets the theme (tenant admin, brand kit, Sixth).
 */
export function accentStyle(accent: AccentSet | null | undefined, theme: 'light' | 'dark' = 'light'): CSSProperties {
  if (!accent) return {};
  const set = theme === 'dark' && accent.dark ? accent.dark : accent;
  const out: Record<string, string> = {};
  const pairs: [string, string][] = [
    ['--accent', set.accent],
    ['--accent-solid', set.solid],
    ['--accent-hover', set.hover],
    ['--accent-subtle', set.subtle],
  ];
  for (const [k, hex] of pairs) {
    const t = toTriplet(hex);
    if (t) out[k] = t;
  }
  return out as CSSProperties;
}

/** Applies an accent to a subtree, e.g. one Hub preview, without touching the document. */
export function AccentScope({ set, theme, children, className }: { set: AccentSet | null | undefined; theme?: 'light' | 'dark'; children: ReactNode; className?: string }) {
  return (
    <div className={className} style={accentStyle(set, theme)}>
      {children}
    </div>
  );
}

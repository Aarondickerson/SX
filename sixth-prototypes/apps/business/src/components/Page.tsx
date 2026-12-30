import type { ReactNode } from 'react';
import { ErrorState, LoadingRows, cn } from '@px/design-system';

export function Page({ children, width = 'wide' }: { children: ReactNode; width?: 'wide' | 'narrow' }) {
  return <div className={cn('mx-auto flex flex-col gap-7 px-4 pb-24 pt-6 md:px-8 md:pt-7', width === 'wide' ? 'max-w-[1040px]' : 'max-w-[760px]')}>{children}</div>;
}

export function PageHeader({ title, eyebrow, description, actions }: { title: string; eyebrow?: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
        <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-ink md:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Loading skeleton, scoped error with retry, or the content (D04 states). */
export function LoadGate({ phase, retry, label, rows = 4, children }: { phase: 'loading' | 'ready' | 'error'; retry: () => void; label: string; rows?: number; children: ReactNode }) {
  if (phase === 'loading') return <LoadingRows rows={rows} label={`Loading ${label}`} />;
  if (phase === 'error') return <ErrorState title={`Couldn't load ${label}`} body="Nothing changed. Try again — the rest of the page still works." onRetry={retry} />;
  return <>{children}</>;
}

/** Filter chips as a radio group (one active filter), keyboard reachable, 44 px targets. */
export function FilterBar<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors duration-quick',
            value === o.value ? 'border-accent bg-accent-subtle font-medium text-ink' : 'border-line text-ink-strong hover:bg-elevated',
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="font-mono text-[11px] text-muted tabular">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export const fmtDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
export const fmtTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
export const fmtDateTime = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** `<input type="datetime-local">` value for an ISO time, in local time. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function fromLocalInput(v: string): string | undefined {
  const t = Date.parse(v);
  return Number.isNaN(t) ? undefined : new Date(t).toISOString();
}

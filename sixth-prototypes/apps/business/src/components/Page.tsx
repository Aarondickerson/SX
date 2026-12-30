import type { ReactNode } from 'react';
import { ErrorState, LoadingRows } from '@px/design-system';

/** Loading skeleton, scoped error with retry, or the content (D04 states). */
export function LoadGate({ phase, retry, label, rows = 4, children }: { phase: 'loading' | 'ready' | 'error'; retry: () => void; label: string; rows?: number; children: ReactNode }) {
  if (phase === 'loading') return <LoadingRows rows={rows} label={`Loading ${label}`} />;
  if (phase === 'error') return <ErrorState title={`Couldn't load ${label}`} body="Nothing changed. Try again — the rest of the page still works." onRetry={retry} />;
  return <>{children}</>;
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

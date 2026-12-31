import type { ReactNode } from 'react';
import { ErrorState, LoadingRows, Page } from '@px/design-system';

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

/**
 * A reading-width page that keeps the content pages' left anchor: the frame
 * is content width and each block is capped at reading width, so titles line
 * up across pages instead of the column centring itself.
 */
export function ReadingPage({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <Page width="content" label={label} className="[&>*]:max-w-reading">
      {children}
    </Page>
  );
}

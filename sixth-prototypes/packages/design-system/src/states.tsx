import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { cn } from './cn';
import { Icon, type IconName } from './icons';
import { Button } from './primitives';

export function LoadingRows({ rows = 4, label = 'Loading' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-3 py-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="skeleton h-8 w-8 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="skeleton h-3 w-2/5" />
            <div className="skeleton h-3 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon = 'info',
  title,
  body,
  action,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-2 py-8">
      <Icon name={icon} size={22} className="text-muted" />
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      {body && <p className="max-w-prose text-sm text-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Couldn't load this",
  body = 'Nothing changed. Try again, or keep working elsewhere.',
  onRetry,
}: {
  title?: string;
  body?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2 py-6">
      <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-bad-text">
        <Icon name="alert" size={18} />
        {title}
      </span>
      <p className="max-w-prose text-sm text-muted">{body}</p>
      {onRetry && (
        <Button size="sm" icon="refresh" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function PermissionNote({ role, what }: { role: string; what: string }) {
  return (
    <div role="note" className="flex items-start gap-2 rounded-input border border-line bg-elevated px-3 py-2.5 text-sm text-ink-strong">
      <Icon name="lock" size={16} className="mt-0.5 text-muted" />
      <span>
        {what} isn't available to the <strong className="font-semibold">{role}</strong> role.
      </span>
    </div>
  );
}

/** Marks anything faked in the prototype. Required on every simulated surface. */
export function SimulatedTag({ children = 'Simulated', className }: { children?: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-dashed border-line-strong px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted',
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Marks a feature that is intentionally not built in this prototype phase. */
export function DeferredNote({ feature, phase, className }: { feature: string; phase?: string; className?: string }) {
  return (
    <div role="note" className={cn('flex items-start gap-2 text-sm text-muted', className)}>
      <Icon name="flag" size={16} className="mt-0.5" />
      <span>
        <strong className="font-medium text-ink-strong">{feature}</strong> is deferred
        {phase ? ` to ${phase}` : ' in this prototype'}.
      </span>
    </div>
  );
}

export function IllustrativePrice({ amount, period, className }: { amount: string; period?: string; className?: string }) {
  return (
    <span className={cn('inline-flex flex-wrap items-baseline gap-x-1.5', className)}>
      <span className="font-mono tabular text-ink">
        {amount}
        {period && <span className="text-muted">/{period}</span>}
      </span>
      <span className="text-[11px] text-muted">Illustrative — not a final price</span>
    </span>
  );
}

/* ─── Live announcements (role=status / role=alert) ───────────────────────── */

type Politeness = 'polite' | 'assertive';
interface Toast {
  id: number;
  message: string;
  tone: 'info' | 'good' | 'bad';
}
interface AnnouncerApi {
  announce: (message: string, opts?: { politeness?: Politeness; tone?: Toast['tone']; toast?: boolean }) => void;
}

const AnnouncerCtx = createContext<AnnouncerApi>({ announce: () => undefined });

/** Provides polite/assertive live regions plus brief visual toasts. */
export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [polite, setPolite] = useState('');
  const [assertive, setAssertive] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const announce = useCallback<AnnouncerApi['announce']>((message, opts = {}) => {
    const { politeness = 'polite', tone = 'info', toast = true } = opts;
    if (politeness === 'assertive') {
      setAssertive('');
      requestAnimationFrame(() => setAssertive(message));
    } else {
      setPolite('');
      requestAnimationFrame(() => setPolite(message));
    }
    if (toast) {
      const id = ++seq.current;
      setToasts((t) => [...t.slice(-2), { id, message, tone }]);
      window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
    }
  }, []);

  const api = useMemo(() => ({ announce }), [announce]);

  return (
    <AnnouncerCtx.Provider value={api}>
      {children}
      <div className="sr-only" role="status" aria-live="polite">
        {polite}
      </div>
      <div className="sr-only" role="alert" aria-live="assertive">
        {assertive}
      </div>
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2" aria-hidden="true">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="rise-in flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink shadow-pop"
          >
            <Icon
              name={t.tone === 'bad' ? 'alert' : t.tone === 'good' ? 'check' : 'info'}
              size={16}
              className={t.tone === 'bad' ? 'text-bad-text' : t.tone === 'good' ? 'text-good-text' : 'text-muted'}
            />
            {t.message}
          </div>
        ))}
      </div>
    </AnnouncerCtx.Provider>
  );
}

export function useAnnouncer(): AnnouncerApi {
  return useContext(AnnouncerCtx);
}

/* ─── Write status (no success before the store confirms) ─────────────────── */

export type WritePhase = 'idle' | 'saving' | 'saved' | 'failed';

export function WriteStatus({ phase, onRetry }: { phase: WritePhase; onRetry?: () => void }) {
  if (phase === 'idle') return null;
  if (phase === 'saving')
    return (
      <span role="status" className="text-xs text-muted">
        Saving…
      </span>
    );
  if (phase === 'saved')
    return (
      <span role="status" className="inline-flex items-center gap-1 text-xs text-good-text">
        <Icon name="check" size={14} /> Saved
      </span>
    );
  return (
    <span role="alert" className="inline-flex items-center gap-2 text-xs text-bad-text">
      <Icon name="alert" size={14} /> Couldn't save. Your changes are still here.
      {onRetry && (
        <button type="button" className="font-medium underline" onClick={onRetry}>
          Try again
        </button>
      )}
    </span>
  );
}

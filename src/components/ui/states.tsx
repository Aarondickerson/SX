import type { ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { Button, Skeleton } from './primitives';
import { cn } from '@/lib/cn';

/* Full state coverage: loading / empty / stale / error / permission-denied. */

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full" />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-elev text-ink-sec">
        {icon ?? <Icon.check size={26} />}
      </div>
      <h3 className="font-display text-lg font-bold text-ink-pri">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-ink-sec">{body}</p>
      {action && <div className="mt-5 flex items-center gap-3">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  body,
  errorRef,
  onRetry,
  onFallback,
  fallbackLabel = 'Work from cached data',
}: {
  title?: string;
  body: string;
  errorRef?: string;
  onRetry?: () => void;
  onFallback?: () => void;
  fallbackLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-bad/30 bg-bad/5 px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-bad/15 text-bad">
        <Icon.cloudOff size={26} />
      </div>
      <h3 className="font-display text-lg font-bold text-ink-pri">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-ink-sec">{body}</p>
      <div className="mt-5 flex items-center gap-3">
        {onRetry && (
          <Button variant="primary" leading={<Icon.refresh size={16} />} onClick={onRetry}>
            Try again
          </Button>
        )}
        {onFallback && (
          <Button variant="secondary" onClick={onFallback}>
            {fallbackLabel}
          </Button>
        )}
      </div>
      {errorRef && <p className="mt-4 font-mono text-[11px] text-ink-ter">Ref {errorRef} · no data lost</p>}
    </div>
  );
}

export function PermissionDenied({ role }: { role?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-line px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-elev text-ink-sec">
        <Icon.lock size={24} />
      </div>
      <h3 className="font-display text-lg font-bold text-ink-pri">You don’t have access</h3>
      <p className="mt-1.5 max-w-sm text-sm text-ink-sec">
        This area isn’t available for your role{role ? ` (${role})` : ''}. Access is enforced on the
        server — ask a workspace admin if you need it.
      </p>
      <div className="mt-5 flex items-center gap-3">
        <Button variant="secondary">Request access</Button>
      </div>
    </div>
  );
}

export function StaleBanner({
  message,
  asOf,
  onRetry,
}: {
  message: string;
  asOf?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/5 px-4 py-3">
      <Icon.alert size={18} className="shrink-0 text-warn" />
      <div className="flex-1 text-sm text-ink-pri">
        {message}
        {asOf && <span className="text-ink-sec"> · as of {asOf}</span>}
      </div>
      {onRetry && (
        <Button size="sm" variant="secondary" leading={<Icon.refresh size={14} />} onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function SyncChip({ label }: { label: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md bg-soft px-2 py-1')}>
      <Icon.refresh size={12} className="text-ink-ter" />
      <span className="font-mono text-[10px] tracking-wide text-ink-ter">{label}</span>
    </span>
  );
}

export function DemoTag() {
  return (
    <span className="rounded bg-elev px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ink-ter">
      Demo data
    </span>
  );
}

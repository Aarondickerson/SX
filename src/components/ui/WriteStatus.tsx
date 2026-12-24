import type { ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { cn } from '@/lib/cn';
import { ariaBusy, type WriteState, type WriteStatus as Status } from '@/lib/writeState';

/**
 * Accessible live status region for a server write (SX-DESIGN-STATE-001 §6).
 *
 * Renders a single `role="status" aria-live="polite"` region that announces
 * SUBMITTING → terminal transitions to assistive tech. The region is ALWAYS in
 * the DOM (even when idle) so a screen reader announces the next change; the
 * visual content is shown only when there is a message. No state is signalled
 * by color alone — every tone pairs an icon with a text label (WCAG 2.2).
 */

type Tone = 'neutral' | 'good' | 'warn' | 'bad';

const TONE: Record<Status, Tone> = {
  idle: 'neutral',
  validating: 'neutral',
  validationError: 'bad',
  submitting: 'neutral',
  success: 'good',
  permissionDenied: 'neutral',
  conflict: 'warn',
  error: 'bad',
  networkLost: 'warn',
};

const TONE_CLASS: Record<Tone, string> = {
  neutral: 'text-ink-sec',
  good: 'text-good-text',
  warn: 'text-warn-text',
  bad: 'text-bad-text',
};

const DOT_CLASS: Record<Tone, string> = {
  neutral: 'bg-ink-ter',
  good: 'bg-good',
  warn: 'bg-warn',
  bad: 'bg-bad',
};

function StatusIcon({ status }: { status: Status }) {
  const spin = status === 'submitting' || status === 'validating';
  if (spin) return <Icon.refresh size={15} className="animate-spin" />;
  if (status === 'success') return <Icon.check size={15} />;
  if (status === 'permissionDenied') return <Icon.lock size={15} />;
  if (status === 'conflict') return <Icon.alert size={15} />;
  if (status === 'networkLost') return <Icon.cloudOff size={15} />;
  if (status === 'error' || status === 'validationError') return <Icon.cloudOff size={15} />;
  return null;
}

export function WriteStatus({
  state,
  action,
  className,
}: {
  state: WriteState;
  /** Optional recovery affordance (e.g. a Retry/Refresh button) rendered beside the message. */
  action?: ReactNode;
  className?: string;
}) {
  const tone = TONE[state.status];
  const hasMessage = state.message != null && state.status !== 'idle';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-busy={ariaBusy(state)}
      className={cn('flex items-center gap-2 text-sm', hasMessage ? 'flex' : 'sr-only', className)}
    >
      {hasMessage && (
        <>
          <span className={cn('inline-block h-1.5 w-1.5 shrink-0 rounded-full', DOT_CLASS[tone])} aria-hidden="true" />
          <span className={cn('shrink-0', TONE_CLASS[tone])} aria-hidden="true">
            <StatusIcon status={state.status} />
          </span>
          <span className={cn('flex-1', TONE_CLASS[tone])}>{state.message}</span>
          {action}
        </>
      )}
    </div>
  );
}

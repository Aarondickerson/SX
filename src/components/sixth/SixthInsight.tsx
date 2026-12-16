import type { ReactNode } from 'react';
import { Sparkle, Icon } from '@/components/icons';
import { Skeleton } from '@/components/ui/primitives';
import { useBrand } from '@/lib/brand';

/**
 * Sixth inline insight (U14, spec §5 node 228:3). A concise, contextual insight
 * with the Sixth label and at most one optional action — not an evidence
 * dashboard. Uses the neutral `--ai-*` surface; loading and not-enabled states
 * are retained.
 */

export type SixthInsightStatus = 'ready' | 'loading' | 'not-enabled';

export interface SixthInsightProps {
  status?: SixthInsightStatus;
  children?: ReactNode;
  /** At most one action that helps the current task. */
  action?: { label: string; onClick?: () => void };
}

function Label() {
  const { brand } = useBrand();
  return (
    <div className="flex items-center gap-1.5">
      <Sparkle size={14} className="text-ai-accent" />
      <span className="text-xs font-semibold text-ai-text">{brand.ai}</span>
      <span className="sr-only">AI assistant</span>
    </div>
  );
}

export function SixthInsight({ status = 'ready', children, action }: SixthInsightProps) {
  return (
    <div className="rounded-lg border border-ai-border bg-ai-surface px-3 py-2.5">
      <Label />
      {status === 'loading' && (
        <>
          <span className="sr-only" role="status">
            Sixth is thinking
          </span>
          <div className="mt-1.5" aria-hidden>
            <Skeleton className="h-3.5 w-2/3" />
          </div>
        </>
      )}
      {status === 'not-enabled' && (
        <p className="mt-1 text-sm text-ai-text-3">Sixth isn’t enabled here.</p>
      )}
      {status === 'ready' && (
        <>
          <p className="mt-1 text-sm leading-relaxed text-ai-text">{children}</p>
          {action && (
            <button
              type="button"
              onClick={action.onClick}
              className="mt-2 inline-flex items-center gap-1.5 rounded text-sm font-semibold text-ai-text transition-colors hover:text-ai-accent"
            >
              <Icon.arrow size={14} className="text-ai-accent" aria-hidden />
              {action.label}
            </button>
          )}
        </>
      )}
    </div>
  );
}

import type { ReactNode } from 'react';
import { Sparkle, Icon } from './icons';
import { useBrand } from '@/lib/brand';

/**
 * Sixth briefing card. AI output is always labeled, advisory, and reviewable —
 * never a diagnosis or an invented availability (design principle).
 *
 * Response-first (U14): the default view is the Sixth label + the answer, on the
 * neutral `--ai-*` surface, with the accent reserved for the Sparkle and
 * primary action. The optional `footer` slot carries response-first extras such
 * as the on-demand "View sources" disclosure (see SixthAnswer); the data/
 * authorization contract stays independent of this presentation.
 */
export function AIBriefing({
  children,
  action,
  footer,
}: {
  children: ReactNode;
  action?: { label: string; onClick?: () => void };
  /** Optional slot rendered inside the card, below the body/action. */
  footer?: ReactNode;
}) {
  const { brand } = useBrand();
  return (
    <div className="rounded-xl border border-ai-border bg-ai-surface p-4">
      <div className="mb-2 flex items-center gap-2">
        <Sparkle size={16} className="text-ai-accent" />
        <span className="text-sm font-semibold text-ai-text">{brand.ai}</span>
        {/* Accessible AI attribution is retained even though the repeated
            visual "AI" badge is dropped (the Sixth label identifies the output). */}
        <span className="sr-only">AI assistant</span>
      </div>
      <div className="text-sm leading-relaxed text-ai-text">{children}</div>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-3 flex w-full items-center gap-2 rounded-lg border border-ai-border px-3 py-2.5 text-left text-sm font-semibold text-ai-text transition-colors hover:border-ai-accent"
        >
          <Icon.arrow size={15} className="text-ai-accent" />
          {action.label}
        </button>
      )}
      {footer}
    </div>
  );
}

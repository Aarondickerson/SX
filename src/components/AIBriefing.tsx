import type { ReactNode } from 'react';
import { Sparkle, Icon } from './icons';
import { useBrand } from '@/lib/brand';

/**
 * Sixth briefing card. AI output is always labeled, advisory, and reviewable —
 * never a diagnosis or an invented availability (design principle).
 *
 * Response-first (U14): the default view is the Sixth label + the answer, on the
 * neutral `--ai-*` surface, with the accent reserved for the Sparkle and
 * primary action. Provenance is a scaffolded slot that stays hidden by default;
 * the on-demand, authorization-enforced "View sources" control is layered on in
 * a later slice. The data contract stays independent of this presentation.
 */
export function AIBriefing({
  children,
  action,
  provenance,
  sourcesOpen = false,
}: {
  children: ReactNode;
  action?: { label: string; onClick?: () => void };
  /** Optional evidence/provenance content. Hidden by default (response-first). */
  provenance?: ReactNode;
  /** Reserved for the later "View sources" control; provenance shows only when true. */
  sourcesOpen?: boolean;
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
      {provenance && sourcesOpen && (
        <div className="mt-3 border-t border-ai-border pt-3 text-sm text-ai-text-2">
          {provenance}
        </div>
      )}
    </div>
  );
}

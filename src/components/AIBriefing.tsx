import type { ReactNode } from 'react';
import { Sparkle, Icon } from './icons';

/**
 * SX Intelligence briefing card. AI output is always labeled, advisory, and
 * reviewable — never a diagnosis or an invented availability (design principle).
 */
export function AIBriefing({
  children,
  action,
}: {
  children: ReactNode;
  action?: { label: string; onClick?: () => void };
}) {
  return (
    <div className="rounded-xl border border-[#3A2A31] bg-plum-dim p-4">
      <div className="mb-2 flex items-center gap-2">
        <Sparkle size={16} className="text-plum-bright" />
        <span className="text-sm font-semibold text-ink-pri">SX Intelligence</span>
        <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-plum-bright">
          AI
        </span>
      </div>
      <p className="text-sm leading-relaxed text-ink-pri">{children}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-3 flex w-full items-center gap-2 rounded-lg bg-surface px-3 py-2.5 text-left text-sm font-semibold text-ink-pri transition-colors hover:bg-elev"
        >
          <Icon.arrow size={15} className="text-plum-bright" />
          {action.label}
        </button>
      )}
    </div>
  );
}

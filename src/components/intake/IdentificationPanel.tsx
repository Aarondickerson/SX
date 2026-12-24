import type { ReactNode } from 'react';
import { Avatar, Badge, Button, StatusDot } from '@/components/ui/primitives';
import { Icon, Sparkle } from '@/components/icons';
import { TypeBadge } from '@/components/contact-bits';
import { SixthAnswer } from '@/components/sixth/SixthAnswer';
import { UNRESOLVED_THRESHOLD, type PossibleMatch, type ReasonKind } from '@/lib/identify';
import { fullName, initials } from '@/lib/format';
import type { ID } from '@/lib/types';

const reasonTone: Record<ReasonKind, 'accent' | 'neutral' | 'amber'> = {
  match: 'accent',
  partial: 'neutral',
  differs: 'amber',
};

function Confidence({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const strong = score >= UNRESOLVED_THRESHOLD;
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold">
      <StatusDot tone={strong ? 'amber' : 'neutral'} />
      <span className={strong ? 'text-warn-text' : 'text-ink-sec'}>
        {pct}% · {strong ? 'Likely same person' : 'Possible'}
      </span>
    </span>
  );
}

export interface IdentificationPanelProps {
  /** `idle` = not enough input yet; `loading` = the authorized read is in flight. */
  status: 'idle' | 'loading' | 'error' | 'ready';
  matches: PossibleMatch[];
  /** Matches the user has marked "Not this person". */
  reviewed: ReadonlySet<ID>;
  onToggleReviewed: (id: ID) => void;
  onRetry?: () => void;
  /** Extra per-match action (association is added by SIXTH-642). */
  renderAction?: (match: PossibleMatch) => ReactNode;
}

/**
 * D04-2 identification: Sixth's advisory possible-matches for a new inquiry.
 * It never blocks typing and never writes — it only shows who this might be
 * and why. Merge is drawn as a separate flow so the two can't be confused.
 */
export function IdentificationPanel({
  status,
  matches,
  reviewed,
  onToggleReviewed,
  onRetry,
  renderAction,
}: IdentificationPanelProps) {
  if (status === 'idle') return null;

  return (
    <section aria-label="Possible existing customers" className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <Sparkle size={16} className="text-ai-accent" aria-hidden />
        <span className="text-sm font-semibold text-ink-pri">Possible existing customers</span>
        <span className="rounded bg-elev px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ink-sec">
          Advisory
        </span>
      </div>

      {status === 'loading' && (
        <div role="status" aria-busy="true" className="flex items-center gap-2 text-sm text-ink-sec">
          <Icon.refresh size={14} className="animate-spin" aria-hidden />
          Checking authorized records…
        </div>
      )}

      {status === 'error' && <SixthAnswer status="error" onRetry={onRetry} />}

      {status === 'ready' && matches.length === 0 && (
        <p role="status" className="flex items-start gap-2 rounded-lg bg-soft p-3 text-sm text-ink-sec">
          <Icon.check size={15} className="mt-0.5 shrink-0 text-good-text" aria-hidden />
          This looks like a new person. Saving creates one clean record — no duplicate.
        </p>
      )}

      {status === 'ready' && matches.length > 0 && (
        <>
          <SixthAnswer limitation="Advisory only — nothing is linked or merged by showing these.">
            {matches.length === 1
              ? 'This may be someone already in your records. Check before saving.'
              : `This may be one of ${matches.length} people already in your records. Check before saving.`}
          </SixthAnswer>
          <ul role="list" className="flex flex-col gap-2.5">
            {matches.map((m) => {
              const { contact: c } = m;
              const isReviewed = reviewed.has(c.id);
              return (
                <li
                  key={c.id}
                  aria-label={`Possible match: ${fullName(c)}`}
                  className="rounded-xl border border-line bg-surface p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <Avatar initials={initials(c)} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-ink-pri">{fullName(c)}</span>
                        <TypeBadge type={c.type} />
                      </div>
                      <div className="text-xs text-ink-sec">{c.phone}</div>
                    </div>
                    <Confidence score={m.score} />
                  </div>
                  {m.reasons.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Why this may match">
                      {m.reasons.map((r) => (
                        <Badge key={r.label} tone={reasonTone[r.kind]}>
                          {r.label}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {renderAction?.(m)}
                    <Button
                      size="sm"
                      variant={isReviewed ? 'subtle' : 'ghost'}
                      aria-pressed={isReviewed}
                      leading={isReviewed ? <Icon.check size={15} /> : undefined}
                      onClick={() => onToggleReviewed(c.id)}
                    >
                      {isReviewed ? 'Marked not this person' : 'Not this person'}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <div className="flex items-start gap-2 rounded-lg bg-soft p-3 text-xs text-ink-sec">
        <Icon.info size={15} className="mt-0.5 shrink-0" aria-hidden />
        <span>
          We never merge automatically. Full record merge is a separate, authorized flow — it never
          happens from intake.
        </span>
      </div>
    </section>
  );
}

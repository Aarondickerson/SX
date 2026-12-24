import type { ReactNode } from 'react';
import { AIBriefing } from '@/components/AIBriefing';
import { Icon } from '@/components/icons';
import { Skeleton } from '@/components/ui/primitives';
import { useSixthSources } from '@/lib/sixth/useSixthSources';
import type { SixthSource, SourcesRequest } from '@/lib/sixth/sources';

/**
 * Sixth response-first grounded answer (U14, spec §3/§6).
 *
 * The default view is the Sixth label + the answer + only the actions that help.
 * No citation chips, record counts, confidence labels or routine "as of"
 * timestamps — provenance is revealed only via the quiet, authorization-enforced
 * "View sources" control. Meaningful limitations stay inline in the answer.
 * Built on the AIBriefing foundation (not forked): state content is the body,
 * the sources disclosure fills AIBriefing's footer slot.
 */

export type SixthStatus =
  | 'complete'
  | 'streaming'
  | 'loading'
  | 'empty'
  | 'error'
  | 'error-unconfirmed'
  | 'permission-denied'
  | 'unavailable';

export interface SixthAction {
  label: string;
  onClick?: () => void;
  /** The one action that helps most; gets a restrained accent border. */
  primary?: boolean;
}

export interface SixthAnswerProps {
  status?: SixthStatus;
  /** The answer body (complete / streaming). */
  children?: ReactNode;
  /** A meaningful limitation kept IN the answer (never hidden behind a timestamp). */
  limitation?: ReactNode;
  /** Only the actions that help the current task. */
  actions?: SixthAction[];
  /** Resting/empty-state suggested prompts. */
  prompts?: string[];
  onPrompt?: (prompt: string) => void;
  /** Enables the on-demand, authorization-enforced "View sources" control. */
  sources?: SourcesRequest;
  /** Retry handler for the error states. */
  onRetry?: () => void;
  /** error-unconfirmed: the retry stays disabled until the outcome is reconciled. */
  reconciled?: boolean;
  /** Where to send the user for access/enablement (permission-denied / unavailable). */
  onAdmin?: () => void;
}

function ActionRow({ actions }: { actions: SixthAction[] }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {actions.map((a) => (
        <button
          key={a.label}
          onClick={a.onClick}
          className={
            'rounded-lg border px-3 py-2 text-sm font-semibold text-ai-text transition-colors hover:border-ai-accent ' +
            (a.primary ? 'border-ai-accent' : 'border-ai-border')
          }
        >
          {a.label}
        </button>
      ))}
    </div>
  );
}

function kindLabel(kind: SixthSource['kind']): string {
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

function SourcesList({ sources }: { sources: SixthSource[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {sources.map((s) => (
        <li key={s.id} className="flex items-start gap-2 text-sm text-ai-text-2">
          <Icon.link size={14} className="mt-0.5 shrink-0 text-ai-text-3" aria-hidden />
          <span className="flex-1">
            <span className="text-ai-text">{s.label}</span>
            <span className="ml-1 text-ai-text-3">· {kindLabel(s.kind)}</span>
            {s.freshness && <span className="ml-1 text-ai-text-3">· {s.freshness}</span>}
            {s.uncertain && (
              <span className="ml-1 inline-flex items-center gap-1 text-ai-text-3">
                <Icon.alert size={12} aria-hidden /> uncertain
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

function ViewSources({ request }: { request: SourcesRequest }) {
  const { open, loading, errored, outcome, toggle, reload } = useSixthSources(request);
  const regionId = 'sixth-sources-region';
  return (
    <div className="mt-3 border-t border-ai-border pt-2">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={regionId}
        className="flex items-center gap-1.5 rounded text-sm text-ai-text-2 transition-colors hover:text-ai-text"
      >
        <Icon.chevDown
          size={14}
          className={'transition-transform ' + (open ? 'rotate-180' : '')}
          aria-hidden
        />
        {open ? 'Hide sources' : 'View sources'}
      </button>
      {open && (
        <div id={regionId} className="mt-3 text-sm">
          {loading && (
            <>
              <span className="sr-only" role="status">
                Loading sources
              </span>
              <div className="flex flex-col gap-2" aria-hidden>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </>
          )}
          {!loading && errored && (
            <div className="flex items-center gap-2 text-ai-text-2">
              <Icon.cloudOff size={15} className="shrink-0" aria-hidden />
              <span className="flex-1">Couldn’t load the sources just now.</span>
              <button
                type="button"
                onClick={reload}
                className="rounded border border-ai-border px-2 py-1 text-xs font-semibold text-ai-text hover:border-ai-accent"
              >
                Try again
              </button>
            </div>
          )}
          {!loading && !errored && outcome?.status === 'denied' && (
            <div className="flex items-start gap-2 text-ai-text-2">
              <Icon.lock size={15} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                You don’t have access to the sources for this answer. Access is enforced on the
                server — ask a workspace admin if you need it.
              </span>
            </div>
          )}
          {!loading && !errored && outcome?.status === 'empty' && (
            <p className="text-ai-text-3">No sources to show for this answer.</p>
          )}
          {!loading && !errored && outcome?.status === 'ok' && (
            <SourcesList sources={outcome.sources} />
          )}
        </div>
      )}
    </div>
  );
}

export function SixthAnswer({
  status = 'complete',
  children,
  limitation,
  actions,
  prompts,
  onPrompt,
  sources,
  onRetry,
  reconciled = false,
  onAdmin,
}: SixthAnswerProps) {
  // Shared states (§6). Each uses text + icon, never colour alone.
  if (status === 'loading') {
    return (
      <AIBriefing>
        <div role="status" aria-busy="true">
          <span className="sr-only">Sixth is thinking</span>
          <span className="text-ai-text-2" aria-hidden>
            Thinking…
          </span>
        </div>
        <div className="mt-2 flex flex-col gap-2" aria-hidden>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </AIBriefing>
    );
  }

  if (status === 'streaming') {
    return (
      <AIBriefing>
        <div role="status" aria-live="polite" aria-busy="true">
          {children}
          <span className="mt-2 inline-flex items-center gap-1.5 text-ai-text-3">
            <Icon.refresh size={13} className="animate-spin" aria-hidden />
            <span>Generating…</span>
          </span>
        </div>
      </AIBriefing>
    );
  }

  if (status === 'empty') {
    return (
      <AIBriefing>
        <p className="text-ai-text-2">Ask Sixth about this workspace.</p>
        {prompts && prompts.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPrompt?.(p)}
                className="rounded-lg border border-ai-border px-3 py-1.5 text-sm text-ai-text transition-colors hover:border-ai-accent"
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </AIBriefing>
    );
  }

  if (status === 'error' || status === 'error-unconfirmed') {
    const unconfirmed = status === 'error-unconfirmed';
    return (
      <AIBriefing>
        <div className="flex items-start gap-2">
          {unconfirmed ? (
            <Icon.alert size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden />
          ) : (
            <Icon.cloudOff size={16} className="mt-0.5 shrink-0 text-ai-text-2" aria-hidden />
          )}
          <span className="text-ai-text">
            {unconfirmed
              ? 'That may not have completed. Sixth is checking before you retry.'
              : 'Couldn’t reach Sixth just now. Nothing was changed.'}
          </span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={unconfirmed && !reconciled}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-ai-border px-3 py-2 text-sm font-semibold text-ai-text transition-colors hover:border-ai-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon.refresh size={14} aria-hidden />
            {unconfirmed && !reconciled ? 'Checking…' : 'Try again'}
          </button>
        )}
      </AIBriefing>
    );
  }

  if (status === 'permission-denied') {
    return (
      <AIBriefing>
        <div className="flex items-start gap-2">
          <Icon.lock size={16} className="mt-0.5 shrink-0 text-ai-text-2" aria-hidden />
          <span className="text-ai-text">
            Sixth can’t answer this with your current access. Access is enforced on the server — ask
            a workspace admin if you need it.
          </span>
        </div>
        {onAdmin && (
          <ActionRow actions={[{ label: 'Ask a workspace admin', onClick: onAdmin }]} />
        )}
      </AIBriefing>
    );
  }

  if (status === 'unavailable') {
    return (
      <AIBriefing>
        <div className="flex items-start gap-2">
          <Icon.info size={16} className="mt-0.5 shrink-0 text-ai-text-2" aria-hidden />
          <span className="text-ai-text">Sixth isn’t enabled for this workspace yet.</span>
        </div>
        {onAdmin && (
          <ActionRow actions={[{ label: 'Contact a workspace admin', onClick: onAdmin }]} />
        )}
      </AIBriefing>
    );
  }

  // status === 'complete'
  return (
    <AIBriefing footer={sources ? <ViewSources request={sources} /> : undefined}>
      {/* The answer announces when it settles or changes (D04: Sixth result via role=status). */}
      <div role="status" aria-live="polite">
        <div>{children}</div>
        {limitation && (
          <div className="mt-2 flex items-start gap-2">
            <Icon.alert size={15} className="mt-0.5 shrink-0 text-warn" aria-hidden />
            <span className="text-ai-text-2">{limitation}</span>
          </div>
        )}
      </div>
      {actions && actions.length > 0 && <ActionRow actions={actions} />}
    </AIBriefing>
  );
}

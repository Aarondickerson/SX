import { useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { RISK_LABEL, type Actor, type CapabilityContract, type CapabilityInput } from '@px/shared-capabilities';
import { Button, Icon, SimulatedTag, Status, Textarea, cn, useAnnouncer } from '@px/design-system';
import type { IntelligenceAdapter } from './adapter';
import type { Execution, ExecutionPhase, Failure, Proposal, RecoveryOption, RequestContext } from './types';

const FAILURE_LABEL: Record<Failure['failure'], string> = {
  ambiguous: 'Ambiguous request',
  invalid: 'Missing or invalid details',
  unauthorized: 'Not permitted',
  processing_failure: 'Processing failed',
  source_unavailable: 'Source unavailable',
};

const dateTimeFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/** Renders a proposal input for people: dates and times read naturally, never as raw ISO strings. */
export function formatInputValue(v: unknown, def?: CapabilityInput): string {
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v)) return v.map((x) => formatInputValue(x)).join(', ');
  if (typeof v === 'string') {
    const t = Date.parse(v);
    if (!Number.isNaN(t)) {
      if (def?.type === 'date') return dateFmt.format(new Date(t));
      if (def?.type === 'datetime' || ISO_DATE_TIME.test(v)) return dateTimeFmt.format(new Date(t));
    }
  }
  return String(v);
}

export function ProposalRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[92px_1fr] gap-2 py-1.5 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </div>
  );
}

export function ProposalCard({
  proposal,
  phase,
  onConfirm,
  onCancel,
  children,
  confirmDisabled,
  hiddenInputs,
  extraRows,
  costDetail,
  confirmLabel,
  footerNote,
  afterDetails,
  afterFooter,
}: {
  proposal: Proposal;
  phase: ExecutionPhase;
  onConfirm: () => void;
  onCancel: () => void;
  /** Product-specific review controls (for example Personal's per-item editors), shown above the details. */
  children?: ReactNode;
  /** Holds Apply while the review controls are incomplete. */
  confirmDisabled?: boolean;
  /** Input keys that the review controls already show, or that are internal, left out of the Inputs row. */
  hiddenInputs?: readonly string[];
  /** Extra detail rows (use `ProposalRow`), shown after Context. */
  extraRows?: ReactNode;
  /** Replaces the default cost text, for products that say who pays. */
  costDetail?: ReactNode;
  /** Replaces the Apply / Confirm and apply label, for example "Already set". */
  confirmLabel?: string;
  /** A short note at the start of the footer. */
  footerNote?: ReactNode;
  /** Shown after the details, for example a payment choice. */
  afterDetails?: ReactNode;
  /** Shown under the footer, for example execution steps. */
  afterFooter?: ReactNode;
}) {
  const busy = phase === 'executing';
  const inputs = Object.entries(proposal.inputs).filter(([k, v]) => v !== undefined && v !== '' && !hiddenInputs?.includes(k));
  return (
    <article aria-label={`Proposal: ${proposal.capability.label}`} className="rise-in rounded-card border border-ai-border bg-surface">
      <header className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <div className="eyebrow">Proposal · not applied</div>
          <h3 className="mt-0.5 text-[15px] font-semibold text-ink">{proposal.capability.label}</h3>
        </div>
        <SimulatedTag />
      </header>
      <div className="px-4 py-3">
        <p className="text-sm text-ink">{proposal.proposedResult}</p>
        {proposal.preview && (
          <ul className="mt-2 list-disc pl-5 text-[13px] text-ink-strong">
            {proposal.preview.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        {children && <div className="mt-3">{children}</div>}
        <dl className="mt-3 divide-y divide-line">
          <ProposalRow label="Intent">{proposal.intent}</ProposalRow>
          <ProposalRow label="Context">{proposal.context.label}</ProposalRow>
          {extraRows}
          {inputs.length > 0 && (
            <ProposalRow label="Inputs">
              <ul>
                {inputs.map(([k, v]) => (
                  <li key={k}>
                    <span className="text-muted">{proposal.capability.inputs.find((i) => i.key === k)?.label ?? k}:</span>{' '}
                    {formatInputValue(v, proposal.capability.inputs.find((i) => i.key === k))}
                  </li>
                ))}
              </ul>
            </ProposalRow>
          )}
          <ProposalRow label="Permission">
            {RISK_LABEL[proposal.permissions.risk]}
            {proposal.permissions.requires.length > 0 && <span className="text-muted"> · needs {proposal.permissions.requires.join(', ')}</span>}
          </ProposalRow>
          <ProposalRow label="Sources">
            <ul>
              {proposal.sources.map((s) => (
                <li key={s.label}>
                  {s.label}
                  {s.freshness && <span className="text-muted"> · {s.freshness}</span>}
                </li>
              ))}
            </ul>
          </ProposalRow>
          <ProposalRow label="Cost">
            {costDetail ?? (proposal.cost ? (
              <span>
                <span className="font-mono tabular">{proposal.cost.display}</span>{' '}
                <span className="text-muted">({proposal.cost.units} {proposal.cost.units === 1 ? 'unit' : 'units'}) · illustrative</span>
              </span>
            ) : (
              <span className="text-muted">No charge</span>
            ))}
          </ProposalRow>
        </dl>
        {afterDetails}
      </div>
      <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-3">
        {footerNote && <span className="mr-auto text-xs text-muted">{footerNote}</span>}
        <Button size="sm" variant="quiet" onClick={onCancel} disabled={busy}>
          Discard
        </Button>
        <Button size="sm" variant="primary" onClick={onConfirm} loading={busy} loadingLabel="Applying…" disabled={confirmDisabled}>
          {confirmLabel ?? (proposal.permissions.needsConfirmation ? 'Confirm and apply' : 'Apply')}
        </Button>
      </footer>
      {afterFooter}
    </article>
  );
}

export function FailureCard({ failure, onRecover }: { failure: Failure; onRecover: (r: RecoveryOption) => void }) {
  return (
    <div role="alert" className="rise-in rounded-card border border-line bg-surface px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <Status tone={failure.failure === 'ambiguous' ? 'warn' : 'bad'}>{failure.label ?? FAILURE_LABEL[failure.failure]}</Status>
        <SimulatedTag />
      </div>
      <h3 className="mt-2 text-[15px] font-semibold text-ink">{failure.title}</h3>
      <p className="mt-1 text-sm text-ink-strong">{failure.message}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {failure.recovery.map((r) => (
          <Button key={`${r.id}-${r.label}`} size="sm" variant={r.id === 'choose' ? 'secondary' : 'quiet'} onClick={() => onRecover(r)}>
            {r.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function ExecutionNote({ execution }: { execution: Execution }) {
  const ok = execution.status === 'succeeded';
  return (
    <div role="status" className={cn('rise-in flex items-start gap-2 rounded-card border px-4 py-3 text-sm', ok ? 'border-good/40 bg-surface' : 'border-line bg-surface')}>
      <Icon name={ok ? 'check' : 'info'} size={18} className={ok ? 'text-good-text' : 'text-muted'} />
      <div>
        <div className="font-medium text-ink">{execution.message}</div>
        {execution.charged && (
          <div className="text-xs text-muted">
            Used {execution.charged.units} {execution.charged.units === 1 ? 'unit' : 'units'} ({execution.charged.display}, illustrative).
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Request → proposal → confirm → execute, with every failure path and a
 * manual route. Shared by both apps; each passes its own adapter and actor.
 */
export function IntelligenceConsole({
  adapter,
  actor,
  context,
  suggestions = [],
  placeholder = 'Ask Sixth to prepare something…',
  request,
  onRequestAccess,
}: {
  adapter: IntelligenceAdapter;
  actor: Actor;
  context: RequestContext;
  suggestions?: string[];
  placeholder?: string;
  /** A request handed over from the page (e.g. a "Create with Sixth" field); a new nonce runs it. */
  request?: { text: string; nonce: number };
  /**
   * Records a simulated access request (for example as an in-app notification
   * to admins) and returns the confirmation to show. Without it the console
   * offers no access request at all, so the button is never a dead end.
   */
  onRequestAccess?: (req: { capability?: CapabilityContract; text: string; actor: Actor }) => { message: string };
}) {
  const navigate = useNavigate();
  const { announce } = useAnnouncer();
  const outage = useSyncExternalStore(adapter.subscribe, adapter.isOutage, adapter.isOutage);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<ExecutionPhase>('idle');
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [execution, setExecution] = useState<Execution | null>(null);
  const [lastText, setLastText] = useState('');
  const [accessNote, setAccessNote] = useState<string | null>(null);

  useEffect(() => {
    if (!request?.text) return;
    setText(request.text);
    void run(request.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.nonce]);

  async function run(request: string, capabilityId?: string) {
    setLastText(request);
    setAccessNote(null);
    setPhase('thinking');
    setProposal(null);
    setFailure(null);
    setExecution(null);
    const r = await adapter.propose({ text: request, actor, context }, { capabilityId });
    if (r.kind === 'proposal') {
      setProposal(r);
      setPhase('proposed');
      announce(`Sixth prepared a proposal: ${r.capability.label}. Nothing has changed yet.`, { toast: false });
    } else {
      setFailure(r);
      setPhase('failed');
      announce(r.title, { politeness: 'assertive', toast: false });
    }
  }

  async function confirm() {
    if (!proposal) return;
    setPhase('executing');
    const ex = await adapter.commit(proposal, { confirmed: true, actor });
    setExecution(ex);
    if (ex.status === 'succeeded') {
      setPhase('succeeded');
      setProposal(null);
      announce(ex.message, { tone: 'good' });
    } else {
      setPhase('failed');
      setFailure(ex.failure ?? null);
      announce(ex.message, { politeness: 'assertive', tone: 'bad' });
    }
  }

  function recover(r: RecoveryOption) {
    if (r.id === 'retry') void run(lastText);
    else if (r.id === 'do_manually') {
      if (r.href) navigate(r.href);
      setFailure(null);
      setPhase('idle');
    } else if (r.id === 'request_access' && onRequestAccess) {
      const { message } = onRequestAccess({ capability: failure?.capability, text: lastText, actor });
      setFailure(null);
      setPhase('idle');
      setAccessNote(message);
      announce(message, { tone: 'good', toast: false });
    } else if (r.id === 'choose' && r.capabilityId) {
      void run(lastText, r.capabilityId);
    } else {
      setFailure(null);
      setPhase('idle');
      document.getElementById('px-intel-input')?.focus();
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run(text);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <SimulatedTag>Simulated responses</SimulatedTag>
      </div>
      {outage && (
        <div role="note" className="flex items-start gap-2 rounded-input border border-warn/40 bg-surface px-3 py-2 text-[13px] text-ink">
          <Icon name="alert" size={16} className="mt-0.5 text-warn-text" />
          Sixth is offline (simulated outage). Every manual control still works.
        </div>
      )}
      <form onSubmit={onSubmit} className="flex flex-col gap-2">
        <label htmlFor="px-intel-input" className="text-[13px] font-medium text-ink-strong">
          What should Sixth prepare?
        </label>
        <Textarea
          id="px-intel-input"
          rows={2}
          value={text}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void run(text);
            }
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted">Sixth proposes; you decide.</span>
          <Button type="submit" size="sm" variant="primary" loading={phase === 'thinking'} loadingLabel="Thinking…">
            Prepare
          </Button>
        </div>
      </form>

      {suggestions.length > 0 && phase === 'idle' && (
        <div>
          <div className="eyebrow mb-1.5">Try</div>
          <ul className="flex flex-col gap-1">
            {suggestions.map((s) => (
              <li key={s}>
                <button type="button" className="w-full rounded-control px-2 py-1.5 text-left text-[13px] max-md:min-h-control-sm text-ink-strong hover:bg-surface" onClick={() => { setText(s); void run(s); }}>
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {phase === 'thinking' && (
        <div role="status" className="flex flex-col gap-2">
          <span className="sr-only">Sixth is preparing a proposal</span>
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-4 w-1/2" />
        </div>
      )}
      {proposal && <ProposalCard proposal={proposal} phase={phase} onConfirm={confirm} onCancel={() => { setProposal(null); setPhase('idle'); announce('Proposal discarded. Nothing changed.', { toast: false }); }} />}
      {failure && (
        <FailureCard
          failure={
            onRequestAccess || !failure.recovery.some((r) => r.id === 'request_access')
              ? failure
              : { ...failure, recovery: failure.recovery.map((r) => (r.id === 'request_access' ? { id: 'clarify' as const, label: 'Rephrase' } : r)) }
          }
          onRecover={recover}
        />
      )}
      {accessNote && (
        <div role="status" className="rise-in rounded-card border border-line bg-surface px-4 py-3 text-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <Icon name="check" size={18} className="mt-0.5 text-good-text" />
              <div>
                <div className="font-medium text-ink">Access request recorded</div>
                <p className="mt-0.5 text-[13px] text-ink-strong">{accessNote}</p>
              </div>
            </div>
            <SimulatedTag />
          </div>
        </div>
      )}
      {execution && execution.status === 'succeeded' && <ExecutionNote execution={execution} />}
    </div>
  );
}

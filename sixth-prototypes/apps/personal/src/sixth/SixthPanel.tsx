import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Checkbox, Icon, Input, Select, SimulatedTag, SixthAttribution, Status, Textarea, cn, useAnnouncer } from '@px/design-system';
import { FailureCard, type Execution, type Failure, type Proposal, type RecoveryOption, type RequestContext } from '@px/intelligence-adapter';
import { RISK_LABEL, type Actor } from '@px/shared-capabilities';
import { applyCharge, decideCharge, money, units, usageRatio } from '../config/billing';
import { LIBRARY } from '../config/library';
import { personalIntelligence, personalScenarios, type ProposedHub, type ReviewItem } from '../config/intelligence';
import { notify, patch, personalStore, usePersonal } from '../data/store';
import type { CapabilityKey } from '../data/types';

type Phase = 'idle' | 'thinking' | 'proposed' | 'executing' | 'succeeded' | 'failed';

const dt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[88px_1fr] gap-2 py-1.5 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </div>
  );
}

const STEPS = ['Checked permission', 'Applied changes', 'Saved'];

/** Item-level review: keep or drop each date, change who is responsible. */
function ItemsReview({ items, onChange, assignable }: { items: ReviewItem[]; onChange: (next: ReviewItem[]) => void; assignable: boolean }) {
  const people = usePersonal((s) => s.members.filter((m) => m.status === 'active'));
  return (
    <ul role="list" aria-label="Items to review" className="mt-2 divide-y divide-line rounded-input border border-line">
      {items.map((it, n) => (
        <li key={it.key} className="flex flex-col gap-1 px-3 py-2">
          <div className="flex items-start gap-2">
            <Checkbox
              checked={it.include}
              onChange={(v) => onChange(items.map((x, i) => (i === n ? { ...x, include: v } : x)))}
              label={`Keep "${it.title}"`}
              hideLabel
            />
            <div className="min-w-0 flex-1 pt-2.5">
              <div className={cn('text-[13px] font-medium', it.include ? 'text-ink' : 'text-muted line-through')}>{it.title}</div>
              <div className="font-mono text-[11.5px] text-muted tabular">
                {dt.format(new Date(it.date))}
                {it.recurrence && it.recurrence !== 'none' ? ` · repeats ${it.recurrence}` : ''}
                {it.meta ? ` · ${it.meta}` : ''}
              </div>
              {it.quote && <div className="mt-0.5 text-[11.5px] italic text-muted">“{it.quote}”</div>}
            </div>
          </div>
          {assignable && it.include && (
            <label className="ml-8 flex items-center gap-2 text-xs text-muted">
              Responsible
              <Select
                aria-label={`Who is responsible for ${it.title}`}
                value={it.assigneeId ?? ''}
                onChange={(e) => onChange(items.map((x, i) => (i === n ? { ...x, assigneeId: e.target.value || undefined } : x)))}
                className="h-9 !w-[170px] text-[13px]"
              >
                <option value="">Everyone</option>
                {people.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name.split(' ')[0]}
                    {m.simulated ? ' (child)' : ''}
                  </option>
                ))}
              </Select>
            </label>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Hub proposals (P04-D04): explain why, then approve, change or remove each one. */
export function HubsReview({ hubs, onChange }: { hubs: ProposedHub[]; onChange: (next: ProposedHub[]) => void }) {
  const set = (n: number, p: Partial<ProposedHub>) => onChange(hubs.map((h, i) => (i === n ? { ...h, ...p } : h)));
  const offered = LIBRARY.filter((l) => l.availability !== 'later');
  return (
    <ul role="list" aria-label="Proposed Hubs" className="mt-2 flex flex-col gap-3">
      {hubs.map((h, n) => (
        <li key={h.key} aria-label={`Proposed Hub ${h.name}`} className={cn('rounded-input border px-3 py-2.5', h.include ? 'border-line bg-surface' : 'border-dashed border-line bg-transparent')}>
          <div className="flex items-center gap-2">
            <Input aria-label={`Name for the ${h.template} Hub`} value={h.name} disabled={!h.include} onChange={(e) => set(n, { name: e.target.value })} className="h-9 flex-1 text-[14px] font-medium" />
            {h.include ? (
              <Button size="sm" variant="quiet" icon="trash" onClick={() => set(n, { include: false })} aria-label={`Remove ${h.name}`}>
                Remove
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => set(n, { include: true })} aria-label={`Keep ${h.name}`}>
                Keep
              </Button>
            )}
          </div>
          {h.include && (
            <>
              <p className="mt-2 text-[12.5px] text-ink-strong">
                <span className="font-medium text-accent">Why: </span>
                {h.why}
              </p>
              <fieldset className="mt-2">
                <legend className="text-[11.5px] text-muted">
                  Includes · {h.context === 'household' ? 'shared with your household' : 'just you'}
                </legend>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {offered.map((c) => {
                    const on = h.capabilities.includes(c.key);
                    return (
                      <button
                        key={c.key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => set(n, { capabilities: on ? h.capabilities.filter((x) => x !== c.key) : [...h.capabilities, c.key as CapabilityKey] })}
                        className={cn(
                          'min-h-8 rounded-full border px-2.5 text-[12px] transition-colors duration-quick',
                          on ? 'border-accent bg-accent-subtle font-medium text-ink' : 'border-line text-muted hover:text-ink',
                        )}
                      >
                        {on && <span aria-hidden="true">✓ </span>}
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

const HIDDEN_INPUTS = new Set(['items', 'hubs', 'billId', 'listId', 'hub', 'hubId', 'newHub', 'alreadyExists', 'distance']);

function CostRow({ proposal }: { proposal: Proposal }) {
  const plan = usePersonal((s) => s.plan);
  if (!proposal.cost || proposal.inputs.alreadyExists) return <span className="text-muted">No charge</span>;
  const d = decideCharge(plan, proposal.cost.units);
  return (
    <span>
      <span className="font-mono tabular">{proposal.cost.display}</span> <span className="text-muted">· {units(proposal.cost.units)} · illustrative</span>
      <br />
      {d.ok ? <span className="text-muted">Paid from: {d.label}</span> : <Status tone="warn">Needs a payment choice</Status>}
    </span>
  );
}

export function SixthPanel({ actor, context, request, suggestions, onClose, autoFocus }: { actor: Actor; context: RequestContext; request?: { text: string; nonce: number }; suggestions: string[]; onClose?: () => void; autoFocus?: boolean }) {
  const navigate = useNavigate();
  const { announce } = useAnnouncer();
  const adapter = personalIntelligence;
  const outage = useSyncExternalStore(adapter.subscribe, adapter.isOutage, adapter.isOutage);
  const plan = usePersonal((s) => s.plan);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [done, setDone] = useState<Execution | null>(null);
  const [step, setStep] = useState(0);
  const [last, setLast] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  async function run(req: string, capabilityId?: string) {
    setLast(req);
    setPhase('thinking');
    setProposal(null);
    setFailure(null);
    setDone(null);
    const r = await adapter.propose({ text: req, actor, context }, { capabilityId });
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

  useEffect(() => {
    if (!request?.text) return;
    setText(request.text);
    void run(request.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.nonce]);

  const exists = !!proposal?.inputs.alreadyExists;
  const charge = proposal?.cost && !exists ? decideCharge(plan, proposal.cost.units) : null;
  const items = proposal?.inputs.items as ReviewItem[] | undefined;
  const hubs = proposal?.inputs.hubs as ProposedHub[] | undefined;
  const nothingKept = (items && items.every((x) => !x.include)) || (hubs && hubs.every((h) => !h.include || !h.name.trim()));

  async function apply() {
    if (!proposal || exists) return;
    if (charge && !charge.ok) return;
    setPhase('executing');
    setStep(1);
    const ex = await adapter.commit(proposal, { confirmed: true, actor });
    if (ex.status === 'succeeded') {
      setStep(3);
      const noop = !!(ex.result as { noop?: boolean } | undefined)?.noop;
      if (proposal.cost && charge?.ok && !noop) {
        const before = personalStore.getState().plan;
        const after = applyCharge(before, charge, proposal.cost.units, proposal.capability.label, `use_${Date.now().toString(36)}`);
        patch((s) => ({ ...s, plan: after }));
        if (usageRatio(before) < before.alertAt && usageRatio(after) >= after.alertAt)
          notify({ kind: 'usage', title: `You've used ${Math.round(usageRatio(after) * 100)}% of your Sixth allowance`, body: 'Add prepaid funds, set a limit, or keep doing things by hand — core planning stays free.', href: '/plan' });
      }
      setDone(noop ? { ...ex, charged: null } : ex);
      setPhase('succeeded');
      setProposal(null);
      announce(ex.message, { tone: 'good' });
    } else {
      setStep(0);
      setFailure(ex.failure ?? null);
      setPhase('failed');
      announce(ex.message, { politeness: 'assertive', tone: 'bad' });
    }
  }

  function recover(r: RecoveryOption) {
    if (r.id === 'retry') void run(last);
    else if (r.id === 'choose' && r.capabilityId) void run(last, r.capabilityId);
    else if (r.id === 'do_manually') {
      setFailure(null);
      setPhase('idle');
      if (r.href) navigate(r.href);
      onClose?.();
    } else if (r.id === 'request_access') {
      notify({ kind: 'attention', title: `${actor.name.split(' ')[0]} asked for help`, body: `“${last}” needs an adult in the household (simulated request).`, href: '/people' });
      announce('Request sent to the adults in your household (in-app, simulated).', { tone: 'good' });
      setFailure(null);
      setPhase('idle');
    } else {
      setFailure(null);
      setPhase('idle');
      inputRef.current?.focus();
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) void run(text.trim());
  };

  return (
    <div className="flex flex-col gap-4" data-testid="sixth-panel">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">Context: {context.label}</span>
        <SimulatedTag>Simulated responses</SimulatedTag>
      </div>
      {outage && (
        <div role="note" className="flex items-start gap-2 rounded-input border border-warn/40 bg-surface px-3 py-2 text-[13px] text-ink">
          <Icon name="alert" size={16} className="mt-0.5 text-warn-text" />
          <span>
            Sixth is offline (simulated outage). Today, Hubs, imports by hand and every manual control still work.{' '}
            <Link to="/import" className="font-medium text-accent underline">
              Add dates by hand
            </Link>
          </span>
        </div>
      )}
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor="px-sixth-input" className="text-[13px] font-medium text-ink-strong">
          What should Sixth set up?
        </label>
        <Textarea
          id="px-sixth-input"
          ref={inputRef}
          rows={2}
          value={text}
          placeholder="Read the school newsletter and add the dates"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (text.trim()) void run(text.trim());
            }
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted">Sixth proposes; you decide.</span>
          <Button type="submit" size="sm" variant="primary" loading={phase === 'thinking'} loadingLabel="Thinking…" disabled={!text.trim()}>
            Prepare
          </Button>
        </div>
      </form>

      {(phase === 'idle' || (phase === 'failed' && failure?.failure === 'ambiguous' && !failure.recovery.some((r) => r.id === 'choose'))) && suggestions.length > 0 && (
        <div>
          <div className="eyebrow mb-1.5">Try</div>
          <ul className="flex flex-col gap-1">
            {suggestions.map((s) => (
              <li key={s}>
                <button type="button" className="min-h-9 w-full rounded-control px-2 py-1.5 text-left text-[13px] text-ink-strong hover:bg-surface" onClick={() => { setText(s); void run(s); }}>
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
          <div className="skeleton h-16 w-full" />
        </div>
      )}

      {proposal && (
        <article aria-label={`Proposal: ${proposal.capability.label}`} className="rise-in rounded-card border border-ai-border bg-surface">
          <header className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
            <div>
              <SixthAttribution />
              <div className="eyebrow mt-1">Proposal · not applied yet</div>
              <h3 className="mt-0.5 text-[15px] font-semibold text-ink">{proposal.capability.label}</h3>
            </div>
            {proposal.simulated && <SimulatedTag />}
          </header>
          <div className="px-4 py-3">
            <p className="text-sm text-ink">{proposal.proposedResult}</p>
            {proposal.preview && (
              <ul className="mt-2 list-disc pl-5 text-[12.5px] text-ink-strong">
                {proposal.preview.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            {hubs && <HubsReview hubs={hubs} onChange={(next) => setProposal({ ...proposal, inputs: { ...proposal.inputs, hubs: next } })} />}
            {items && (
              <>
                {items.length === 0 ? (
                  <p className="mt-2 text-[13px] text-muted">Nothing found. Try a wider radius.</p>
                ) : (
                  <ItemsReview items={items} assignable={proposal.capability.id === 'personal.import.schedule'} onChange={(next) => setProposal({ ...proposal, inputs: { ...proposal.inputs, items: next } })} />
                )}
              </>
            )}
            <dl className="mt-3 divide-y divide-line">
              <Row label="Intent">{proposal.intent}</Row>
              <Row label="Context">{proposal.context.label}</Row>
              {typeof proposal.inputs.hub === 'string' && (
                <Row label="Lands in">
                  {proposal.inputs.hub}
                  {proposal.inputs.newHub ? <span className="text-muted"> · new Hub, created only if you apply</span> : null}
                </Row>
              )}
              {Object.entries(proposal.inputs)
                .filter(([k, v]) => !HIDDEN_INPUTS.has(k) && v !== undefined && v !== '')
                .map(([k, v]) => (
                  <Row key={k} label={proposal.capability.inputs.find((i) => i.key === k)?.label ?? k}>
                    {typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) ? dt.format(new Date(v)) : String(v)}
                  </Row>
                ))}
              <Row label="Permission">
                {RISK_LABEL[proposal.permissions.risk]}
                <span className="text-muted"> · as {actor.roleLabel}</span>
              </Row>
              <Row label="Sources">
                <ul>
                  {proposal.sources.map((s) => (
                    <li key={s.label}>
                      {s.label}
                      {s.freshness && <span className="text-muted"> · {s.freshness}</span>}
                    </li>
                  ))}
                </ul>
              </Row>
              <Row label="Cost">
                <CostRow proposal={proposal} />
              </Row>
            </dl>
            {charge && !charge.ok && (
              <div role="note" className="mt-3 rounded-input border border-warn/40 px-3 py-2 text-[13px]">
                <p className="text-ink">{charge.reason}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => { navigate('/plan'); onClose?.(); }}>
                    Add funds or turn on pay as you go
                  </Button>
                  <Button size="sm" variant="quiet" onClick={() => { navigate(personalIntelligenceManual(proposal)); onClose?.(); }}>
                    Do it yourself
                  </Button>
                </div>
              </div>
            )}
          </div>
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-3">
            {proposal.permissions.needsConfirmation && <span className="mr-auto text-xs text-muted">Changes shared household data. Confirm to apply.</span>}
            <Button size="sm" variant="quiet" disabled={phase === 'executing'} onClick={() => { setProposal(null); setPhase('idle'); announce('Proposal discarded. Nothing changed.', { toast: false }); }}>
              Discard
            </Button>
            {exists ? (
              <Button size="sm" variant="primary" disabled>
                Already set
              </Button>
            ) : (
              <Button size="sm" variant="primary" onClick={apply} loading={phase === 'executing'} loadingLabel="Applying…" disabled={!!nothingKept || (charge !== null && !charge.ok)}>
                {proposal.permissions.needsConfirmation ? 'Confirm and apply' : 'Apply'}
              </Button>
            )}
          </footer>
          {phase === 'executing' && (
            <ol aria-label="Execution status" className="border-t border-line px-4 py-2 text-[12.5px]">
              {STEPS.map((s, n) => (
                <li key={s} className={n < step ? 'text-good-text' : 'text-muted'}>
                  {n < step ? '✓' : '○'} {s}
                </li>
              ))}
            </ol>
          )}
        </article>
      )}

      {failure && (
        <FailureCard
          failure={{
            ...failure,
            recovery: failure.recovery.map((r): RecoveryOption => {
              if (r.id !== 'request_access') return r;
              if (actor.role === 'child') return { ...r, label: 'Ask an adult in your household' };
              const href = personalScenarios.find((sc) => sc.capabilityId === failure.capability?.id)?.manualHref ?? '/today';
              return { id: 'do_manually', label: 'Do it yourself instead', href };
            }),
          }}
          onRecover={recover}
        />
      )}

      {done && (
        <div role="status" className="rise-in rounded-card border border-good/40 bg-surface px-4 py-3 text-sm">
          <div className="flex items-start gap-2">
            <Icon name="check" size={18} className="text-good-text" />
            <div>
              <div className="font-medium text-ink">{done.message}</div>
              <ol aria-label="Execution status" className="mt-1 text-xs text-muted">
                {STEPS.map((s) => (
                  <li key={s}>✓ {s}</li>
                ))}
              </ol>
              {done.charged && (
                <div className="mt-1 text-xs text-muted">
                  Used {units(done.charged.units)} ({money(done.charged.units)}, illustrative).{' '}
                  <Link to="/plan" className="text-accent underline">
                    Usage
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function personalIntelligenceManual(p: Proposal): string {
  const sc = { 'personal.import.schedule': '/import', 'personal.hub.create': '/library', 'personal.events.find': '/hubs/t/running', 'personal.follow.create': '/follows' } as Record<string, string>;
  return sc[p.capability.id] ?? '/today';
}

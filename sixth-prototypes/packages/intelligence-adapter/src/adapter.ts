import { checkPermission, needsConfirmation, validateInputs, type CapabilityRegistry } from '@px/shared-capabilities';
import type { Execution, Failure, Handler, IntelligenceRequest, Proposal, ProposeResult, RecoveryOption, Scenario, UsageEvent } from './types';

/**
 * Deterministic, offline stand-in for Sixth intelligence. Same input, same
 * output: keyword scenarios map text to a typed capability, the shared
 * permission check runs, and nothing changes until `commit`. Every response
 * is simulated and labelled so in the UI.
 */

export interface AdapterOptions {
  registry: CapabilityRegistry;
  scenarios: Scenario[];
  handlers: Record<string, Handler>;
  latencyMs?: number;
  now?: () => Date;
}

export interface IntelligenceAdapter {
  /** `capabilityId` resolves an ambiguous request to the option the user chose. */
  propose(req: IntelligenceRequest, opts?: { capabilityId?: string }): Promise<ProposeResult>;
  commit(proposal: Proposal, opts: { confirmed: boolean; actor: IntelligenceRequest['actor'] }): Promise<Execution>;
  setOutage(on: boolean): void;
  isOutage(): boolean;
  setSourceAvailable(source: string, available: boolean): void;
  isSourceAvailable(source: string): boolean;
  usage(): UsageEvent[];
  subscribe(listener: () => void): () => void;
}

function scoreScenario(s: Scenario, text: string): number {
  const t = text.toLowerCase();
  let score = 0;
  for (const group of s.match) {
    const hit = group.some((k) => t.includes(k));
    if (!hit) return 0;
    score += 1;
  }
  return score;
}

const manual = (href?: string): RecoveryOption => ({ id: 'do_manually', label: 'Do it yourself instead', href });

export function createIntelligenceAdapter(opts: AdapterOptions): IntelligenceAdapter {
  const latency = opts.latencyMs ?? 450;
  const now = opts.now ?? (() => new Date());
  let outage = false;
  const offline = new Set<string>();
  const usage: UsageEvent[] = [];
  const listeners = new Set<() => void>();
  const scenarioById = new Map(opts.scenarios.map((s) => [s.id, s]));
  const proposalScenario = new Map<string, string>();
  let seq = 0;

  const emit = () => listeners.forEach((l) => l());
  const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), latency));

  function fail(f: Omit<Failure, 'kind'>): Failure {
    return { kind: 'failure', ...f };
  }

  function proposeSync(req: IntelligenceRequest, chosen?: string): ProposeResult {
    const text = req.text.trim();

    if (outage)
      return fail({
        failure: 'source_unavailable',
        label: 'Sixth offline',
        title: 'Sixth is unavailable right now',
        message: 'This is a simulated outage. Everything else keeps working; you can do this yourself.',
        recovery: [manual(), { id: 'retry', label: 'Try again' }],
      });

    if (!text)
      return fail({
        failure: 'invalid',
        title: 'Tell Sixth what you need',
        message: 'Type what you want to do, for example "remind me to call Ada tomorrow".',
        recovery: [{ id: 'clarify', label: 'Write a request' }],
      });

    const ranked = opts.scenarios
      .map((s) => ({ s, score: scoreScenario(s, text) }))
      .filter((x) => x.score > 0 && (!chosen || x.s.capabilityId === chosen))
      .sort((a, b) => b.score - a.score);

    if (ranked.length === 0)
      return fail({
        failure: 'ambiguous',
        title: "Sixth isn't sure what you mean",
        message: "It didn't match anything it can do here. Try rewording, or pick a suggestion.",
        recovery: [{ id: 'clarify', label: 'Rephrase' }, manual()],
      });

    const top = ranked.filter((x) => x.score === ranked[0].score);
    if (top.length > 1)
      return fail({
        failure: 'ambiguous',
        title: 'Which did you mean?',
        message: 'That request fits more than one action. Pick one and Sixth will prepare it.',
        recovery: top.map((x) => ({
          id: 'choose' as const,
          label: opts.registry.get(x.s.capabilityId)?.label ?? x.s.intent,
          capabilityId: x.s.capabilityId,
        })),
      });

    const scenario = top[0].s;
    const capability = opts.registry.get(scenario.capabilityId);
    if (!capability)
      return fail({
        failure: 'processing_failure',
        title: "Sixth couldn't prepare that",
        message: `The capability "${scenario.capabilityId}" isn't registered. Nothing changed.`,
        recovery: [manual(scenario.manualHref)],
      });

    const perm = checkPermission(capability, req.actor, 'intelligence');
    if (!perm.allowed)
      return fail({
        failure: 'unauthorized',
        label: perm.reason === 'deferred' ? 'Not supported yet' : undefined,
        title: perm.reason === 'deferred' ? 'Not in this prototype yet' : "You can't do that here",
        message: perm.message,
        capability,
        recovery: perm.reason === 'deferred' ? [manual(scenario.manualHref)] : [{ id: 'request_access', label: 'Ask an admin for access' }],
      });

    if (scenario.dependsOn && offline.has(scenario.dependsOn))
      return fail({
        failure: 'source_unavailable',
        title: `${scenario.dependsOn} isn't reachable`,
        message: `Sixth needs ${scenario.dependsOn} for this, and it's unavailable (simulated). Nothing changed.`,
        capability,
        recovery: [{ id: 'retry', label: 'Try again' }, manual(scenario.manualHref)],
      });

    const inputs = scenario.extract?.(text, req) ?? {};
    const errors = validateInputs(capability, inputs);
    if (!errors.length && scenario.validate) errors.push(...scenario.validate(inputs, text, req));
    if (errors.length)
      return fail({
        failure: 'invalid',
        title: 'Sixth needs a bit more',
        message: errors.join(' '),
        errors,
        capability,
        recovery: [{ id: 'edit_inputs', label: 'Add the missing details' }, manual(scenario.manualHref)],
      });

    const { result, preview } = scenario.describe(inputs, req);
    const id = `prop_${++seq}`;
    proposalScenario.set(id, scenario.id);
    return {
      kind: 'proposal',
      id,
      capability,
      intent: scenario.intent,
      context: req.context,
      inputs,
      proposedResult: result,
      preview,
      permissions: { risk: capability.risk, needsConfirmation: needsConfirmation(capability), requires: capability.requires },
      sources: scenario.sources?.(req) ?? [{ label: req.context.label, kind: 'record' }],
      cost: capability.intelligenceCost ?? null,
      simulated: true,
    };
  }

  function commitSync(proposal: Proposal, confirmed: boolean, actor: IntelligenceRequest['actor']): Execution {
    const scenario = scenarioById.get(proposalScenario.get(proposal.id) ?? '');
    const base = { kind: 'execution' as const, proposalId: proposal.id };
    if (proposal.permissions.needsConfirmation && !confirmed)
      return { ...base, status: 'needs_confirmation', message: 'Confirm to continue. Nothing has changed.', charged: null };

    const perm = checkPermission(proposal.capability, actor, 'intelligence');
    if (!perm.allowed) {
      const f = fail({ failure: 'unauthorized', title: "You can't do that here", message: perm.message, recovery: [manual(scenario?.manualHref)] });
      return { ...base, status: 'failed', message: f.message, failure: f, charged: null };
    }

    const handler = opts.handlers[proposal.capability.id];
    if (outage || scenario?.failOnCommit || !handler) {
      const f = fail({
        failure: outage ? 'source_unavailable' : 'processing_failure',
        label: outage ? 'Sixth offline' : undefined,
        title: "Sixth couldn't finish",
        message: 'Nothing changed. Try again, or do it yourself.',
        capability: proposal.capability,
        recovery: [{ id: 'retry', label: 'Try again' }, manual(scenario?.manualHref)],
      });
      return { ...base, status: 'failed', message: f.message, failure: f, charged: null };
    }

    try {
      const out = handler(proposal.inputs, actor);
      if (proposal.cost) {
        usage.push({ at: now().toISOString(), capabilityId: proposal.capability.id, units: proposal.cost.units, display: proposal.cost.display });
      }
      proposalScenario.delete(proposal.id);
      return { ...base, status: 'succeeded', message: out.message, result: out.result, charged: proposal.cost };
    } catch (e) {
      const f = fail({
        failure: 'processing_failure',
        title: "Sixth couldn't finish",
        message: `${e instanceof Error ? e.message : 'Unknown error'}. Nothing changed.`,
        capability: proposal.capability,
        recovery: [{ id: 'retry', label: 'Try again' }, manual(scenario?.manualHref)],
      });
      return { ...base, status: 'failed', message: f.message, failure: f, charged: null };
    }
  }

  return {
    propose: (req, o) => wait(proposeSync(req, o?.capabilityId)),
    async commit(proposal, { confirmed, actor }) {
      const r = await wait(commitSync(proposal, confirmed, actor));
      emit();
      return r;
    },
    setOutage(on) {
      outage = on;
      emit();
    },
    isOutage: () => outage,
    setSourceAvailable(source, available) {
      if (available) offline.delete(source);
      else offline.add(source);
      emit();
    },
    isSourceAvailable: (source) => !offline.has(source),
    usage: () => [...usage],
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

/** Synchronous variant for unit tests (latency 0, no timers). */
export function createTestAdapter(opts: Omit<AdapterOptions, 'latencyMs'>) {
  return createIntelligenceAdapter({ ...opts, latencyMs: 0 });
}

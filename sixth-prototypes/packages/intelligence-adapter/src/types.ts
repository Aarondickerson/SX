import type { Actor, CapabilityContract, IllustrativeCost, RiskLevel } from '@px/shared-capabilities';

export type FailureKind = 'ambiguous' | 'invalid' | 'unauthorized' | 'processing_failure' | 'source_unavailable';

export interface Source {
  label: string;
  kind: 'record' | 'import' | 'policy' | 'simulated';
  ref?: string;
  /** Freshness note, e.g. "synced 4 min ago (simulated)". */
  freshness?: string;
}

export interface RequestContext {
  /** Human label of where the user is, e.g. "Today" or "Running Hub". */
  label: string;
  route?: string;
  recordId?: string;
}

export interface IntelligenceRequest {
  text: string;
  actor: Actor;
  context: RequestContext;
}

export interface RecoveryOption {
  id: 'clarify' | 'edit_inputs' | 'do_manually' | 'retry' | 'request_access' | 'choose';
  label: string;
  /** Route for a manual path, when there is one. */
  href?: string;
  /** For `choose`: capability to retry with. */
  capabilityId?: string;
}

export interface Proposal {
  kind: 'proposal';
  id: string;
  capability: CapabilityContract;
  intent: string;
  context: RequestContext;
  inputs: Record<string, unknown>;
  /** Plain-language description of what will change. Nothing has changed yet. */
  proposedResult: string;
  preview?: string[];
  permissions: { risk: RiskLevel; needsConfirmation: boolean; requires: string[] };
  sources: Source[];
  cost: IllustrativeCost | null;
  simulated: boolean;
}

export interface Failure {
  kind: 'failure';
  failure: FailureKind;
  /** Chip text when the kind's default label would mislead (unsupported, outage). */
  label?: string;
  title: string;
  message: string;
  recovery: RecoveryOption[];
  capability?: CapabilityContract;
  errors?: string[];
  sources?: Source[];
}

export type ProposeResult = Proposal | Failure;

export type ExecutionPhase = 'idle' | 'thinking' | 'proposed' | 'confirming' | 'executing' | 'succeeded' | 'failed';

export interface Execution {
  kind: 'execution';
  proposalId: string;
  status: 'succeeded' | 'failed' | 'needs_confirmation';
  message: string;
  result?: unknown;
  failure?: Failure;
  charged: IllustrativeCost | null;
}

export interface Scenario {
  id: string;
  capabilityId: string;
  /** Lower-case keywords; every group needs at least one hit. */
  match: string[][];
  intent: string;
  extract?: (text: string, req: IntelligenceRequest) => Record<string, unknown>;
  /** Problems with the extracted inputs beyond missing fields (a past deadline, an impossible time); each becomes an "invalid" failure. */
  validate?: (inputs: Record<string, unknown>, text: string, req: IntelligenceRequest) => string[];
  describe: (inputs: Record<string, unknown>, req: IntelligenceRequest) => { result: string; preview?: string[] };
  sources?: (req: IntelligenceRequest) => Source[];
  /** Named external source this scenario reads (can be switched off to demo "source unavailable"). */
  dependsOn?: string;
  /** Forces a processing failure on commit, to demo recovery. */
  failOnCommit?: boolean;
  /** Manual route for the same task, offered on every failure. */
  manualHref?: string;
}

export type Handler = (inputs: Record<string, unknown>, actor: Actor) => { message: string; result?: unknown };

export interface UsageEvent {
  at: string;
  capabilityId: string;
  units: number;
  display: string;
}

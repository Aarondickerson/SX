/**
 * Canonical server-write state machine (SX-DESIGN-STATE-001 / U02).
 *
 * A pure, framework-agnostic model of the async life-cycle every server write
 * shares — inquiry intake, pipeline stage move, task create, task status
 * toggle, note create. It encodes the *honest in-between* states (validating /
 * conflict / rollback / network-lost / permission-denied) the design spec
 * requires, so the write hooks and their UI can be driven from one reducer and
 * unit-tested without React.
 *
 * This module is deliberately backend-agnostic: it holds no TanStack Query, no
 * adapter, and no idempotency-key storage. It only answers "given the current
 * state and what just happened, what state are we in, and what does the UI owe
 * the user?" — including the idempotency-key *policy* (reuse vs rotate) as pure
 * predicates the hooks apply to their own key ref.
 *
 * Honesty rules encoded here (spec §2, §5):
 *  - A strict-pending write never reports SUCCESS before the server confirms.
 *  - Every non-success terminal state retains the user's input.
 *  - A rolled-back write says "nothing was created/saved" and is retryable.
 *  - A conflict is reconciled (refresh/compare) — never silently overwritten.
 *  - An ambiguous outcome (network lost) is reconciled before a blind retry;
 *    the retry reuses the SAME idempotency key so the server dedupes it.
 */

/** Every state a server write can occupy. */
export type WriteStatus =
  | 'idle'
  | 'validating'
  | 'validationError'
  | 'submitting'
  | 'success'
  | 'permissionDenied'
  | 'conflict'
  | 'error'
  | 'networkLost';

/** The UI-facing snapshot. `message` is honest, specific copy; `fieldErrors`
 * are retained for `validationError` so inputs can show inline messages. */
export interface WriteState {
  status: WriteStatus;
  message: string | null;
  fieldErrors: Record<string, string> | null;
}

/** Events that drive transitions. Messages override the honest default. */
export type WriteEvent =
  | { type: 'submit' }
  | { type: 'invalid'; fieldErrors?: Record<string, string>; message?: string }
  | { type: 'valid' }
  | { type: 'succeed'; message?: string }
  | { type: 'deny'; message?: string }
  | { type: 'conflict'; message?: string }
  | { type: 'fail'; message?: string }
  | { type: 'networkLost'; message?: string }
  | { type: 'retry' }
  | { type: 'reset' };

export const IDLE: WriteState = { status: 'idle', message: null, fieldErrors: null };

/** Honest default copy per state (spec §3/§5). Callers pass operation-specific
 * copy via the event `message` (e.g. "Inquiry created · follow-up assigned"). */
export const DEFAULT_MESSAGES: Record<WriteStatus, string | null> = {
  idle: null,
  validating: 'Checking…',
  validationError: 'Please fix the highlighted fields.',
  submitting: 'Saving…',
  success: 'Saved.',
  permissionDenied: 'Access is enforced on the server.',
  conflict: 'This record changed — refresh to compare.',
  error: 'Couldn’t save — nothing was created. Retry.',
  networkLost: 'Still saving… check your connection.',
};

function to(status: WriteStatus, message?: string, fieldErrors?: Record<string, string>): WriteState {
  return {
    status,
    message: message ?? DEFAULT_MESSAGES[status],
    fieldErrors: fieldErrors ?? null,
  };
}

/** Terminal states a submit can resolve into (excludes the transient ones). */
const OUTCOME_EVENTS = new Set(['succeed', 'deny', 'conflict', 'fail', 'networkLost']);

function applyOutcome(event: WriteEvent): WriteState {
  switch (event.type) {
    case 'succeed':
      return to('success', event.message);
    case 'deny':
      return to('permissionDenied', event.message);
    case 'conflict':
      return to('conflict', event.message);
    case 'fail':
      return to('error', event.message);
    case 'networkLost':
      return to('networkLost', event.message);
    default:
      return IDLE;
  }
}

/**
 * Pure transition. Illegal transitions (e.g. an outcome arriving while idle)
 * return the current state unchanged, so a stray or duplicated event can never
 * corrupt the UI — important because a lost-then-arriving network response can
 * race a user-driven reset.
 */
export function writeReducer(state: WriteState, event: WriteEvent): WriteState {
  switch (event.type) {
    case 'reset':
      return IDLE;

    case 'submit':
      // Begin a fresh attempt from idle or any terminal state (re-submit).
      return isPending(state) ? state : to('validating');

    case 'retry':
      // Resubmit the same logical submission from a non-success terminal.
      // (The hook reuses the same idempotency key — see retainsIdempotencyKey.)
      return isTerminal(state) && state.status !== 'success' ? to('submitting') : state;

    case 'invalid':
      return state.status === 'validating'
        ? to('validationError', event.message, event.fieldErrors)
        : state;

    case 'valid':
      return state.status === 'validating' ? to('submitting') : state;

    default:
      // An operation outcome is only valid while a request is in flight.
      if (OUTCOME_EVENTS.has(event.type)) {
        return state.status === 'submitting' ? applyOutcome(event) : state;
      }
      return state;
  }
}

// ── Derived selectors (the UI contract) ──────────────────────────────────────

/** A request is in flight (validating or submitting). Disable submit + set
 * `aria-busy` while true; never allow a second submit. */
export function isPending(state: WriteState): boolean {
  return state.status === 'validating' || state.status === 'submitting';
}

/** A state the machine rests in until the user acts again. */
export function isTerminal(state: WriteState): boolean {
  return (
    state.status === 'success' ||
    state.status === 'validationError' ||
    state.status === 'permissionDenied' ||
    state.status === 'conflict' ||
    state.status === 'error' ||
    state.status === 'networkLost'
  );
}

export function isSuccess(state: WriteState): boolean {
  return state.status === 'success';
}

/** Any non-success resolution the user may need to see/recover from. */
export function isFailure(state: WriteState): boolean {
  return isTerminal(state) && state.status !== 'success';
}

/** Whether the submit control may be enabled (ignores caller-side blockers
 * like an unresolved duplicate, which the caller ANDs in). */
export function canSubmit(state: WriteState): boolean {
  return !isPending(state);
}

/** `aria-busy` value for the submit control / status region. */
export function ariaBusy(state: WriteState): boolean {
  return isPending(state);
}

/** Preserve the user's input on every non-success state (spec §5): only a
 * confirmed success is allowed to clear a form / textarea / card position. */
export function retainsInput(state: WriteState): boolean {
  return state.status !== 'success';
}

/** A plain retry (reuse same key) is safe from these states. A conflict is NOT
 * here: it must be reconciled (refresh/compare) before any resubmit. */
export function isRetryable(state: WriteState): boolean {
  return state.status === 'error' || state.status === 'networkLost';
}

/** The outcome is unknown/ambiguous — reconcile with the server before retry;
 * the retry MUST reuse the same idempotency key so the server dedupes it. */
export function isAmbiguous(state: WriteState): boolean {
  return state.status === 'networkLost';
}

/** Requires a server reconcile (refresh/compare) rather than a blind resubmit. */
export function requiresReconcile(state: WriteState): boolean {
  return state.status === 'conflict' || state.status === 'networkLost';
}

/**
 * Idempotency-key policy (spec §2, finding M4): the key is stable per logical
 * submission. Rotate it ONLY after a confirmed success; across every other
 * outcome keep the same key so a retry after a lost/failed response dedupes
 * server-side instead of creating a duplicate.
 */
export function retainsIdempotencyKey(state: WriteState): boolean {
  return state.status !== 'success';
}

/**
 * Convenience bridge for components that drive the status region from a
 * mutation's `{ isPending, error }` plus a local "just succeeded" flag, instead
 * of dispatching events. Pure and unit-tested so the mapping (incl. honest copy
 * and classifying permission/conflict/network outcomes) lives in one place.
 */
export function describeAsync(opts: {
  isPending: boolean;
  error?: Error | null;
  succeeded?: boolean;
  isPermission?: boolean;
  isConflict?: boolean;
  isNetwork?: boolean;
  messages?: Partial<Record<WriteStatus, string>>;
}): WriteState {
  const msg = (status: WriteStatus): string | undefined => opts.messages?.[status];

  if (opts.isPending) return to('submitting', msg('submitting'));
  if (opts.succeeded) return to('success', msg('success'));
  if (opts.error) {
    if (opts.isPermission) return to('permissionDenied', msg('permissionDenied'));
    if (opts.isConflict) return to('conflict', msg('conflict'));
    if (opts.isNetwork) return to('networkLost', msg('networkLost'));
    return to('error', msg('error'));
  }
  return IDLE;
}

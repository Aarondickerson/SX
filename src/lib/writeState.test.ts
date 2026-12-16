import { describe, it, expect } from 'vitest';
import {
  IDLE,
  writeReducer,
  isPending,
  isTerminal,
  isSuccess,
  isFailure,
  canSubmit,
  ariaBusy,
  retainsInput,
  isRetryable,
  isAmbiguous,
  requiresReconcile,
  retainsIdempotencyKey,
  describeAsync,
  DEFAULT_MESSAGES,
  type WriteState,
} from './writeState';

const submitting = (): WriteState =>
  writeReducer(writeReducer(IDLE, { type: 'submit' }), { type: 'valid' });

describe('writeReducer transitions', () => {
  it('idle → validating → submitting on a valid submit', () => {
    const v = writeReducer(IDLE, { type: 'submit' });
    expect(v.status).toBe('validating');
    const s = writeReducer(v, { type: 'valid' });
    expect(s.status).toBe('submitting');
  });

  it('validating → validationError retains field errors + message', () => {
    const v = writeReducer(IDLE, { type: 'submit' });
    const e = writeReducer(v, { type: 'invalid', fieldErrors: { phone: 'Enter a valid phone' } });
    expect(e.status).toBe('validationError');
    expect(e.fieldErrors).toEqual({ phone: 'Enter a valid phone' });
  });

  it('submitting → success with operation-specific message', () => {
    const s = writeReducer(submitting(), { type: 'succeed', message: 'Inquiry created · follow-up assigned' });
    expect(s.status).toBe('success');
    expect(s.message).toBe('Inquiry created · follow-up assigned');
  });

  it('submitting → each failure outcome', () => {
    expect(writeReducer(submitting(), { type: 'deny' }).status).toBe('permissionDenied');
    expect(writeReducer(submitting(), { type: 'conflict' }).status).toBe('conflict');
    expect(writeReducer(submitting(), { type: 'fail' }).status).toBe('error');
    expect(writeReducer(submitting(), { type: 'networkLost' }).status).toBe('networkLost');
  });

  it('uses honest default copy when no message is supplied', () => {
    expect(writeReducer(submitting(), { type: 'fail' }).message).toBe(DEFAULT_MESSAGES.error);
    expect(writeReducer(submitting(), { type: 'conflict' }).message).toBe(DEFAULT_MESSAGES.conflict);
  });

  it('ignores an outcome that arrives when no request is in flight (stray/duplicate)', () => {
    // A lost-then-arriving response must not resurrect a terminal/idle state.
    expect(writeReducer(IDLE, { type: 'succeed' })).toEqual(IDLE);
    const done = writeReducer(submitting(), { type: 'succeed' });
    expect(writeReducer(done, { type: 'fail' })).toEqual(done);
  });

  it('retry resubmits only from a non-success terminal state', () => {
    const failed = writeReducer(submitting(), { type: 'fail' });
    expect(writeReducer(failed, { type: 'retry' }).status).toBe('submitting');
    const ok = writeReducer(submitting(), { type: 'succeed' });
    expect(writeReducer(ok, { type: 'retry' }).status).toBe('success'); // no-op from success
  });

  it('reset returns to idle', () => {
    expect(writeReducer(submitting(), { type: 'reset' })).toEqual(IDLE);
  });

  it('does not allow a double-submit while pending', () => {
    const s = submitting();
    expect(writeReducer(s, { type: 'submit' })).toBe(s);
  });
});

describe('writeState selectors', () => {
  it('isPending/ariaBusy/canSubmit track in-flight state', () => {
    const s = submitting();
    expect(isPending(s)).toBe(true);
    expect(ariaBusy(s)).toBe(true);
    expect(canSubmit(s)).toBe(false);
    expect(canSubmit(IDLE)).toBe(true);
  });

  it('isTerminal/isSuccess/isFailure classify outcomes', () => {
    const ok = writeReducer(submitting(), { type: 'succeed' });
    const bad = writeReducer(submitting(), { type: 'fail' });
    expect(isTerminal(ok)).toBe(true);
    expect(isSuccess(ok)).toBe(true);
    expect(isFailure(ok)).toBe(false);
    expect(isFailure(bad)).toBe(true);
  });

  it('retainsInput only clears on confirmed success', () => {
    expect(retainsInput(writeReducer(submitting(), { type: 'fail' }))).toBe(true);
    expect(retainsInput(writeReducer(submitting(), { type: 'conflict' }))).toBe(true);
    expect(retainsInput(writeReducer(submitting(), { type: 'succeed' }))).toBe(false);
  });

  it('isRetryable is true for error/networkLost but NOT conflict', () => {
    expect(isRetryable(writeReducer(submitting(), { type: 'fail' }))).toBe(true);
    expect(isRetryable(writeReducer(submitting(), { type: 'networkLost' }))).toBe(true);
    expect(isRetryable(writeReducer(submitting(), { type: 'conflict' }))).toBe(false);
  });

  it('conflict + networkLost require reconcile; networkLost is ambiguous', () => {
    const conflict = writeReducer(submitting(), { type: 'conflict' });
    const lost = writeReducer(submitting(), { type: 'networkLost' });
    expect(requiresReconcile(conflict)).toBe(true);
    expect(requiresReconcile(lost)).toBe(true);
    expect(isAmbiguous(lost)).toBe(true);
    expect(isAmbiguous(conflict)).toBe(false);
  });

  it('idempotency key is retained on every non-success, rotated on success', () => {
    expect(retainsIdempotencyKey(writeReducer(submitting(), { type: 'fail' }))).toBe(true);
    expect(retainsIdempotencyKey(writeReducer(submitting(), { type: 'networkLost' }))).toBe(true);
    expect(retainsIdempotencyKey(writeReducer(submitting(), { type: 'succeed' }))).toBe(false);
  });
});

describe('describeAsync', () => {
  it('maps pending → submitting (wins over error/success)', () => {
    expect(describeAsync({ isPending: true, error: new Error('x') }).status).toBe('submitting');
  });

  it('maps a plain error → error with honest default copy', () => {
    const s = describeAsync({ isPending: false, error: new Error('boom') });
    expect(s.status).toBe('error');
    expect(s.message).toBe(DEFAULT_MESSAGES.error);
  });

  it('classifies permission / conflict / network outcomes', () => {
    expect(describeAsync({ isPending: false, error: new Error(), isPermission: true }).status).toBe('permissionDenied');
    expect(describeAsync({ isPending: false, error: new Error(), isConflict: true }).status).toBe('conflict');
    expect(describeAsync({ isPending: false, error: new Error(), isNetwork: true }).status).toBe('networkLost');
  });

  it('maps succeeded → success with an operation-specific message', () => {
    const s = describeAsync({ isPending: false, succeeded: true, messages: { success: 'Note added' } });
    expect(s.status).toBe('success');
    expect(s.message).toBe('Note added');
  });

  it('is idle when nothing is happening', () => {
    expect(describeAsync({ isPending: false }).status).toBe('idle');
  });
});

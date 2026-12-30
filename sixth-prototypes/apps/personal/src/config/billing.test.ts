import { applyCharge, decideCharge, usageRatio } from './billing';
import type { Plan } from '../data/types';

const base: Plan = {
  tier: 'free',
  introUnits: 200,
  introEndsAt: new Date(Date.now() + 10 * 86_400_000).toISOString(),
  usedUnits: 0,
  memberUnitsUsed: 0,
  prepaidCents: 0,
  paymentAuthorized: false,
  payg: false,
  monthlyLimitCents: null,
  paygSpentCents: 0,
  alertAt: 0.8,
  usage: [],
};

describe('simulated billing', () => {
  it('uses the complimentary allowance first, then blocks without a payment choice', () => {
    expect(decideCharge(base, 6)).toMatchObject({ ok: true, from: 'allowance' });
    const spent = { ...base, usedUnits: 198 };
    expect(decideCharge(spent, 6)).toMatchObject({ ok: false });
    expect(decideCharge({ ...spent, introEndsAt: new Date(Date.now() - 1000).toISOString(), usedUnits: 0 }, 1)).toMatchObject({ ok: false });
  });

  it('falls back to prepaid funds, then pay as you go within the limit', () => {
    const out = { ...base, usedUnits: 200 };
    expect(decideCharge({ ...out, prepaidCents: 500 }, 6)).toMatchObject({ ok: true, from: 'prepaid' });
    const payg = { ...out, payg: true, paymentAuthorized: true, monthlyLimitCents: 10 };
    expect(decideCharge(payg, 6)).toMatchObject({ ok: true, from: 'payg' });
    expect(decideCharge({ ...payg, paygSpentCents: 8 }, 6)).toMatchObject({ ok: false, reason: expect.stringMatching(/limit/) });
  });

  it('membership units cover usage before anything else', () => {
    expect(decideCharge({ ...base, tier: 'trial' }, 6)).toMatchObject({ ok: true, from: 'membership' });
  });

  it('applying a charge records usage and moves the right balance', () => {
    const d = decideCharge(base, 6);
    if (!d.ok) throw new Error('expected ok');
    const next = applyCharge(base, d, 6, 'Import', 'u1');
    expect(next.usedUnits).toBe(6);
    expect(next.usage[0]).toMatchObject({ units: 6, paidFrom: 'allowance' });
    expect(usageRatio(next)).toBeCloseTo(0.03);
  });
});

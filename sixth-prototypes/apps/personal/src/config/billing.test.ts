import { allowanceUsed, applyCharge, decideCharge, memberUsed, paygSpent, usageRatio } from './billing';
import type { Plan, UsageRow } from '../data/types';

const base: Plan = {
  tier: 'free',
  introUnits: 200,
  introEndsAt: new Date(Date.now() + 10 * 86_400_000).toISOString(),
  prepaidCents: 0,
  paymentAuthorized: false,
  payg: false,
  monthlyLimitCents: null,
  alertAt: 0.8,
  usage: [],
};

const row = (units: number, paidFrom: UsageRow['paidFrom'], at = new Date().toISOString()): UsageRow => ({ id: `u${Math.random()}`, at, label: 'x', units, cost: units, paidFrom });
const used = (n: number): Plan => ({ ...base, usage: [row(n, 'allowance')] });

describe('simulated billing', () => {
  it('uses the complimentary allowance first, then blocks without a payment choice', () => {
    expect(decideCharge(base, 6)).toMatchObject({ ok: true, from: 'allowance' });
    expect(decideCharge(used(198), 6)).toMatchObject({ ok: false });
    expect(decideCharge({ ...base, introEndsAt: new Date(Date.now() - 1000).toISOString() }, 1)).toMatchObject({ ok: false });
  });

  it('falls back to prepaid funds, then pay as you go within the limit', () => {
    const out = used(200);
    expect(decideCharge({ ...out, prepaidCents: 500 }, 6)).toMatchObject({ ok: true, from: 'prepaid' });
    const payg = { ...out, payg: true, paymentAuthorized: true, monthlyLimitCents: 10 };
    expect(decideCharge(payg, 6)).toMatchObject({ ok: true, from: 'payg' });
    expect(decideCharge({ ...payg, usage: [...payg.usage, row(8, 'payg')] }, 6)).toMatchObject({ ok: false, reason: expect.stringMatching(/limit/) });
  });

  it('membership units cover usage before anything else and count from the period start', () => {
    expect(decideCharge({ ...base, tier: 'trial' }, 6)).toMatchObject({ ok: true, from: 'membership' });
    const old = row(1400, 'membership', new Date(Date.now() - 40 * 86_400_000).toISOString());
    expect(memberUsed({ ...base, tier: 'member', periodStartedAt: new Date(Date.now() - 86_400_000).toISOString(), usage: [old] })).toBe(0);
  });

  it('every figure comes from the one ledger', () => {
    const d = decideCharge(base, 6);
    if (!d.ok) throw new Error('expected ok');
    const next = applyCharge(base, d, 6, 'Import', 'u1');
    expect(allowanceUsed(next)).toBe(6);
    expect(next.usage[0]).toMatchObject({ units: 6, paidFrom: 'allowance' });
    expect(usageRatio(next)).toBeCloseTo(0.03);
    const lastMonth = row(50, 'payg', new Date(new Date().getFullYear(), new Date().getMonth() - 1, 15).toISOString());
    expect(paygSpent({ ...base, usage: [lastMonth, row(7, 'payg')] })).toBe(7);
  });
});

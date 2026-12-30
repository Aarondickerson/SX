import type { Plan } from '../data/types';

/**
 * Simulated commercial model (P03-D07, P07-D01..D04). Every figure is a
 * placeholder for the prototype and is shown with the "Illustrative" label.
 * Names, prices and allowances are not approved (P07-D04).
 */
export const ILLUSTRATIVE = {
  unitCents: 1,
  membershipMonthlyCents: 800,
  membershipUnits: 1500,
  trialDays: 30,
  topUps: [500, 1000, 2500],
  limits: [500, 1000, 2000],
};

export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export type PaySource = 'allowance' | 'membership' | 'prepaid' | 'payg';

export type ChargeDecision =
  | { ok: true; from: PaySource; cents: number; label: string }
  | { ok: false; cents: number; reason: string };

export function introActive(plan: Plan, now = new Date()): boolean {
  return now.getTime() < new Date(plan.introEndsAt).getTime() && plan.usedUnits < plan.introUnits;
}

export function introDaysLeft(plan: Plan, now = new Date()): number {
  return Math.max(0, Math.ceil((new Date(plan.introEndsAt).getTime() - now.getTime()) / 86_400_000));
}

/**
 * Where a billable Sixth action would be paid from. Core planning is never
 * billed (P07-D02); billable processing needs allowance, membership units,
 * prepaid funds or an authorized pay-as-you-go limit. Never charges silently.
 */
export function decideCharge(plan: Plan, units: number, now = new Date()): ChargeDecision {
  const cents = units * ILLUSTRATIVE.unitCents;
  if ((plan.tier === 'member' || plan.tier === 'trial') && plan.memberUnitsUsed + units <= ILLUSTRATIVE.membershipUnits)
    return { ok: true, from: 'membership', cents, label: plan.tier === 'trial' ? 'Membership trial units' : 'Membership units' };
  if (now.getTime() < new Date(plan.introEndsAt).getTime() && plan.usedUnits + units <= plan.introUnits)
    return { ok: true, from: 'allowance', cents, label: 'Complimentary allowance' };
  if (plan.prepaidCents >= cents) return { ok: true, from: 'prepaid', cents, label: 'Prepaid balance' };
  if (plan.payg && plan.paymentAuthorized && (plan.monthlyLimitCents === null || plan.paygSpentCents + cents <= plan.monthlyLimitCents))
    return { ok: true, from: 'payg', cents, label: 'Pay as you go' };
  if (plan.payg && plan.paymentAuthorized)
    return { ok: false, cents, reason: 'This would go over the monthly limit you set. Raise the limit, add prepaid funds, or do it yourself.' };
  return { ok: false, cents, reason: 'Your complimentary allowance is used up. Add prepaid funds or turn on pay as you go to continue with Sixth. Everything you can do by hand stays free.' };
}

export function applyCharge(plan: Plan, d: Extract<ChargeDecision, { ok: true }>, units: number, label: string, id: string, now = new Date()): Plan {
  const row = { id, at: now.toISOString(), label, units, cost: d.cents, paidFrom: d.from };
  const next = { ...plan, usage: [row, ...plan.usage] };
  if (d.from === 'membership') next.memberUnitsUsed += units;
  if (d.from === 'allowance') next.usedUnits += units;
  if (d.from === 'prepaid') next.prepaidCents -= d.cents;
  if (d.from === 'payg') next.paygSpentCents += d.cents;
  return next;
}

/** Share of the active allowance used, for high-usage alerts (P03-D08). */
export function usageRatio(plan: Plan): number {
  if (plan.tier === 'member' || plan.tier === 'trial') return plan.memberUnitsUsed / ILLUSTRATIVE.membershipUnits;
  return plan.usedUnits / plan.introUnits;
}

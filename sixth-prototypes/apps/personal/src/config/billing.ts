import type { Plan, UsageRow } from '../data/types';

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
export const units = (n: number) => `${n} unit${n === 1 ? '' : 's'}`;

export type PaySource = 'allowance' | 'membership' | 'prepaid' | 'payg';

export type ChargeDecision =
  | { ok: true; from: PaySource; cents: number; label: string }
  | { ok: false; cents: number; reason: string };

const sum = (rows: UsageRow[], pick: (r: UsageRow) => number) => rows.reduce((n, r) => n + pick(r), 0);

/** Complimentary allowance units used, from the ledger. */
export function allowanceUsed(plan: Plan): number {
  return sum(plan.usage.filter((r) => r.paidFrom === 'allowance'), (r) => r.units);
}

/** Membership units used this period, from the ledger. */
export function memberUsed(plan: Plan): number {
  const from = plan.periodStartedAt ? new Date(plan.periodStartedAt).getTime() : 0;
  return sum(plan.usage.filter((r) => r.paidFrom === 'membership' && new Date(r.at).getTime() >= from), (r) => r.units);
}

/** Pay-as-you-go spend this calendar month, from the ledger. */
export function paygSpent(plan: Plan, now = new Date()): number {
  const month = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  return sum(plan.usage.filter((r) => r.paidFrom === 'payg' && new Date(r.at).getTime() >= month), (r) => r.cost);
}

export function introActive(plan: Plan, now = new Date()): boolean {
  return now.getTime() < new Date(plan.introEndsAt).getTime() && allowanceUsed(plan) < plan.introUnits;
}

export function introDaysLeft(plan: Plan, now = new Date()): number {
  return Math.max(0, Math.ceil((new Date(plan.introEndsAt).getTime() - now.getTime()) / 86_400_000));
}

/**
 * Where a billable Sixth action would be paid from. Core planning is never
 * billed (P07-D02); billable processing needs allowance, membership units,
 * prepaid funds or an authorized pay-as-you-go limit. Never charges silently.
 */
export function decideCharge(plan: Plan, n: number, now = new Date()): ChargeDecision {
  const cents = n * ILLUSTRATIVE.unitCents;
  if ((plan.tier === 'member' || plan.tier === 'trial') && memberUsed(plan) + n <= ILLUSTRATIVE.membershipUnits)
    return { ok: true, from: 'membership', cents, label: plan.tier === 'trial' ? 'Membership trial units' : 'Membership units' };
  if (now.getTime() < new Date(plan.introEndsAt).getTime() && allowanceUsed(plan) + n <= plan.introUnits)
    return { ok: true, from: 'allowance', cents, label: 'Complimentary allowance' };
  if (plan.prepaidCents >= cents) return { ok: true, from: 'prepaid', cents, label: 'Prepaid balance' };
  if (plan.payg && plan.paymentAuthorized && (plan.monthlyLimitCents === null || paygSpent(plan, now) + cents <= plan.monthlyLimitCents))
    return { ok: true, from: 'payg', cents, label: 'Pay as you go' };
  if (plan.payg && plan.paymentAuthorized)
    return { ok: false, cents, reason: 'This would go over the monthly limit you set. Raise the limit, add prepaid funds, or do it yourself.' };
  return { ok: false, cents, reason: 'Your complimentary allowance is used up. Add prepaid funds or turn on pay as you go to continue with Sixth. Everything you can do by hand stays free.' };
}

/** Records the charge in the ledger. Prepaid is a balance, so it is drawn down here too. */
export function applyCharge(plan: Plan, d: Extract<ChargeDecision, { ok: true }>, n: number, label: string, id: string, now = new Date()): Plan {
  const row: UsageRow = { id, at: now.toISOString(), label, units: n, cost: d.cents, paidFrom: d.from };
  return { ...plan, usage: [row, ...plan.usage], prepaidCents: d.from === 'prepaid' ? plan.prepaidCents - d.cents : plan.prepaidCents };
}

/** Share of the active allowance used, for high-usage alerts (P03-D08). */
export function usageRatio(plan: Plan): number {
  if (plan.tier === 'member' || plan.tier === 'trial') return memberUsed(plan) / ILLUSTRATIVE.membershipUnits;
  return allowanceUsed(plan) / plan.introUnits;
}

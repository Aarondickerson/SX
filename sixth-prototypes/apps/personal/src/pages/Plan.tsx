import { useState } from 'react';
import { Button, Card, ConfirmDialog, DeferredNote, IllustrativePrice, Page, PageHeader, PermissionNote, SectionHeading, Select, SimulatedTag, Status, Toggle, useAnnouncer, Grid, GridItem } from '@px/design-system';
import { at } from '@px/prototype-data';
import { can, roleLabel } from '../config/capabilities';
import { ILLUSTRATIVE, allowanceUsed, introActive, introDaysLeft, memberUsed, money, paygSpent, usageRatio } from '../config/billing';
import { patch, usePersonal } from '../data/store';
import type { Plan } from '../data/types';
import { useMe } from '../shell/PersonalShell';
import { decisions } from '../ui/Page';

const dt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const day = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric' });
const PAID: Record<string, string> = { allowance: 'Complimentary allowance', membership: 'Membership units', prepaid: 'Prepaid balance', payg: 'Pay as you go' };

/**
 * Commercial experience, fully simulated (P03-D07, P07-D01..D04). Every figure
 * is illustrative; no payment provider is called. Core planning stays free and
 * cancelling never removes records.
 */
export function PlanPage() {
  const me = useMe();
  const { announce } = useAnnouncer();
  const plan = usePersonal((s) => s.plan);
  const recordCount = usePersonal((s) => s.records.length);
  const [confirm, setConfirm] = useState<null | 'cancel' | 'authorize'>(null);
  const [showAll, setShowAll] = useState(false);
  const set = (p: Partial<Plan>) => patch((s) => ({ ...s, plan: { ...s.plan, ...p } }));
  const ratio = usageRatio(plan);
  const member = plan.tier === 'member' || plan.tier === 'trial';
  const used = member ? memberUsed(plan) : allowanceUsed(plan);
  const cap = member ? ILLUSTRATIVE.membershipUnits : plan.introUnits;
  const meterRows = plan.usage.filter((u) => (member ? u.paidFrom === 'membership' && (!plan.periodStartedAt || u.at >= plan.periodStartedAt) : u.paidFrom === 'allowance'));
  const rows = showAll ? plan.usage : plan.usage.slice(0, 20);

  const useUp = () => {
    const left = cap - used;
    if (left <= 0) return;
    const row = { id: `use_sim_${Date.now().toString(36)}`, at: new Date().toISOString(), label: 'Simulated heavy use (prototype control)', units: left, cost: left * ILLUSTRATIVE.unitCents, paidFrom: member ? ('membership' as const) : ('allowance' as const) };
    set({ usage: [row, ...plan.usage] });
    announce(`Added ${left} simulated units to the usage history.`);
  };

  if (!can(me, 'billing.manage')) {
    return (
      <Page>
        <PageHeader eyebrow="Plan & usage" title="Plan & usage" />
        <PermissionNote role={roleLabel(me)} what="Billing and usage" />
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Plan & usage"
        title="Plan & usage"
        description="Planning by hand is free forever. Sixth’s reading and generating use units. Every price, allowance and plan name here is illustrative and not final."
        meta={decisions(['P03-D07', 'P03-D08', 'P07-D01', 'P07-D02', 'P07-D03', 'P07-D04'])}
        actions={<SimulatedTag>No real payments</SimulatedTag>}
      />

      <Grid>
        <GridItem span={{ md: 8, lg: 4 }}>
          <Card className="h-full" label="Current plan">
            <p className="eyebrow">Current plan</p>
            <p className="mt-1 text-h2 font-semibold text-ink" data-testid="plan-tier">
              {plan.tier === 'free' ? 'Free' : plan.tier === 'trial' ? 'Membership trial' : 'Membership'}
            </p>
            <p className="mt-1 text-caption text-ink-strong">
              {plan.tier === 'free' && 'Hubs, views, household sharing, imports by hand, reminders: all free.'}
              {plan.tier === 'trial' && plan.trialEndsAt && `Trial ends ${day.format(new Date(plan.trialEndsAt))}. Cancel any time before then; nothing is charged in this prototype.`}
              {plan.tier === 'member' && `${ILLUSTRATIVE.membershipUnits.toLocaleString()} Sixth units each month.`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {plan.tier === 'free' && (
                <>
                  <Button variant="primary" onClick={() => { set({ tier: 'trial', trialEndsAt: at(ILLUSTRATIVE.trialDays, 23, 59), periodStartedAt: new Date().toISOString() }); announce(`Membership trial started (simulated, ${ILLUSTRATIVE.trialDays} days).`, { tone: 'good' }); }}>
                    Start {ILLUSTRATIVE.trialDays}-day trial
                  </Button>
                  <Button onClick={() => (plan.paymentAuthorized ? (set({ tier: 'member', periodStartedAt: new Date().toISOString() }), announce('Membership started (simulated).', { tone: 'good' })) : setConfirm('authorize'))}>Become a member</Button>
                </>
              )}
              {plan.tier === 'trial' && (
                <Button variant="primary" onClick={() => (plan.paymentAuthorized ? (set({ tier: 'member' }), announce('Membership started (simulated).', { tone: 'good' })) : setConfirm('authorize'))}>
                  Keep membership after trial
                </Button>
              )}
              {member && (
                <Button variant="quiet" onClick={() => setConfirm('cancel')}>
                  Cancel {plan.tier === 'trial' ? 'trial' : 'membership'}
                </Button>
              )}
            </div>
            <div className="mt-3">
              <IllustrativePrice amount={money(ILLUSTRATIVE.membershipMonthlyCents)} period="month" />
            </div>
          </Card>
        </GridItem>

        <GridItem span={{ md: 8, lg: 4 }}>
          <Card className="h-full" label="Sixth usage">
            <p className="eyebrow">{member ? 'Membership units this month' : 'Complimentary allowance'}</p>
            <p className="mt-1 text-h2 font-semibold text-ink tabular" data-testid="usage-figure">
              {used} / {cap} units
            </p>
            <div role="progressbar" aria-label="Allowance used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)} className="mt-2 h-2 overflow-hidden rounded-full bg-elevated">
              <div className={ratio >= plan.alertAt ? 'h-full bg-warn' : 'h-full bg-accent'} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
            </div>
            <p className="mt-2 text-caption text-ink-strong">
              {member ? 'Resets monthly (illustrative).' : introActive(plan) ? `${introDaysLeft(plan)} days left of the complimentary allowance.` : 'Complimentary allowance used up or ended.'}
            </p>
            <p className="mt-1 text-xs text-muted">The sum of the {meterRows.length} {member ? 'membership' : 'allowance'} row{meterRows.length === 1 ? '' : 's'} in Usage history below.</p>
            {ratio >= plan.alertAt && <Status tone="warn">Over your {Math.round(plan.alertAt * 100)}% alert</Status>}
            <label className="mt-3 flex items-center justify-between gap-2 text-caption text-ink-strong">
              Alert me at
              <Select aria-label="Usage alert threshold" value={String(plan.alertAt)} onChange={(e) => { set({ alertAt: Number(e.target.value) }); announce('Alert threshold saved.'); }} className="!w-auto">
                {[0.5, 0.8, 0.9].map((v) => (
                  <option key={v} value={v}>
                    {v * 100}%
                  </option>
                ))}
              </Select>
            </label>
          </Card>
        </GridItem>

        <GridItem span={{ md: 8, lg: 4 }}>
          <Card className="h-full" label="Prepaid and pay as you go">
            <p className="eyebrow">Prepaid balance</p>
            <p className="mt-1 text-h2 font-semibold text-ink tabular" data-testid="prepaid">
              {money(plan.prepaidCents)}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ILLUSTRATIVE.topUps.map((c) => (
                <Button key={c} size="sm" onClick={() => (plan.paymentAuthorized ? (set({ prepaidCents: plan.prepaidCents + c }), announce(`Added ${money(c)} prepaid (simulated).`, { tone: 'good' })) : setConfirm('authorize'))}>
                  Add {money(c)}
                </Button>
              ))}
            </div>
            <div className="mt-3 border-t border-line pt-3">
              <Toggle
                checked={plan.payg}
                onChange={(v) => (v && !plan.paymentAuthorized ? setConfirm('authorize') : (set({ payg: v }), announce(v ? 'Pay as you go on (simulated).' : 'Pay as you go off.')))}
                label="Pay as you go"
                description={`${money(ILLUSTRATIVE.unitCents * 100)} per 100 units, only after allowances. Illustrative.`}
              />
              <label className="mt-2 flex items-center justify-between gap-2 text-caption text-ink-strong">
                Monthly limit
                <Select
                  aria-label="Monthly limit"
                  value={plan.monthlyLimitCents === null ? 'none' : String(plan.monthlyLimitCents)}
                  onChange={(e) => { set({ monthlyLimitCents: e.target.value === 'none' ? null : Number(e.target.value) }); announce('Monthly limit saved.'); }}
                  className="!w-auto"
                >
                  <option value="none">No limit</option>
                  {ILLUSTRATIVE.limits.map((c) => (
                    <option key={c} value={c}>
                      {money(c)}
                    </option>
                  ))}
                </Select>
              </label>
              <p className="mt-1 text-xs text-muted">
                Spent this month: {money(paygSpent(plan))} · payment method: {plan.paymentAuthorized ? 'test card authorized (simulated)' : 'none'}
              </p>
              {plan.paymentAuthorized && (
                <Button size="sm" variant="quiet" className="mt-1 px-0" onClick={() => { set({ paymentAuthorized: false, payg: false }); announce('Payment method removed (simulated).'); }}>
                  Remove payment method
                </Button>
              )}
            </div>
          </Card>
        </GridItem>
      </Grid>

      <section aria-labelledby="hist-h">
        <SectionHeading
          id="hist-h"
          title="Usage history"
          action={
            used < cap ? (
              <Button size="sm" variant="quiet" onClick={useUp}>
                Use up the {member ? 'membership units' : 'allowance'} <SimulatedTag />
              </Button>
            ) : undefined
          }
        />
        {plan.usage.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No Sixth usage yet.</p>
        ) : (
          <table className="mt-3 w-full text-left text-caption">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-2 font-medium">When</th>
                <th className="py-2 font-medium">What</th>
                <th className="py-2 text-right font-medium">Units</th>
                <th className="py-2 pr-6 text-right font-medium">Cost (illustrative)</th>
                <th className="hidden py-2 font-medium sm:table-cell">Paid from</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((u) => (
                <tr key={u.id}>
                  <td className="py-2 font-mono text-caption tabular text-muted">{dt.format(new Date(u.at))}</td>
                  <td className="py-2 text-ink">{u.label}</td>
                  <td className="py-2 text-right font-mono tabular">{u.units}</td>
                  <td className="py-2 pr-6 text-right font-mono tabular">{money(u.cost)}</td>
                  <td className="hidden py-2 text-muted sm:table-cell">{PAID[u.paidFrom]}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-line-strong text-ink-strong">
              <tr>
                <td className="py-2" />
                <td className="py-2 font-medium">{member ? 'Membership units this period' : 'Allowance used'}</td>
                <td className="py-2 text-right font-mono font-medium tabular" data-testid="history-total">{meterRows.reduce((n, u) => n + u.units, 0)}</td>
                <td className="py-2 pr-6" />
                <td className="hidden sm:table-cell" />
              </tr>
            </tfoot>
          </table>
        )}
        {plan.usage.length > 20 && (
          <Button size="sm" variant="quiet" className="mt-2" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Show the latest 20' : `Show all ${plan.usage.length}`}
          </Button>
        )}
      </section>

      <section className="flex flex-col gap-1">
        <DeferredNote feature="Real checkout, taxes, receipts and refunds" phase="a later phase with a payment provider" />
        <DeferredNote feature="Final plan names and prices" phase="founder pricing decisions (P07-D04)" />
      </section>

      <ConfirmDialog
        open={confirm === 'cancel'}
        title={`Cancel ${plan.tier === 'trial' ? 'the trial' : 'membership'}?`}
        description={`You go back to Free. All ${recordCount} of your records, Hubs and household stay exactly as they are; only extra Sixth units stop.`}
        confirmLabel="Cancel and keep my records"
        tone="danger"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          set({ tier: 'free', trialEndsAt: undefined });
          setConfirm(null);
          announce(`Back on Free. ${recordCount} records kept.`, { tone: 'good' });
        }}
      />
      <ConfirmDialog
        open={confirm === 'authorize'}
        title="Add a test payment method?"
        description="Simulated: no card details are collected and nothing is charged. This only unlocks the paid controls in the prototype."
        confirmLabel="Authorize test card"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          set({ paymentAuthorized: true });
          setConfirm(null);
          announce('Test payment method authorized (simulated). Choose again to continue.', { tone: 'good' });
        }}
      />
    </Page>
  );
}

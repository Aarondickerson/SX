import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Field, Icon, Input, Segmented, Select, SimulatedTag, SixthAttribution, SixthWordmark, Textarea, ThemeToggle, cn, useAnnouncer } from '@px/design-system';
import { PRESETS } from '../brand/brandkit';
import { INTENTS, TEMPLATES, templatesFromText } from '../config/library';
import { createHubs, proposeHubs, type ProposedHub } from '../config/intelligence';
import { kitOf, members, patch, prefsOf, setKitFor, setPrefsFor, usePersonal } from '../data/store';
import type { HouseholdRole, HubTemplate, Prefs } from '../data/types';
import { HubsReview } from '../sixth/SixthPanel';

const STEPS = ['What you’re juggling', 'Your Hubs', 'Make it yours', 'Household', 'Ready'];
const TARGET_SECONDS = 180;

function useElapsed(startedAt?: string): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return startedAt ? Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000)) : 0;
}

const NONE: ProposedHub[] = [];

const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

/**
 * Adaptive onboarding (P04-D02, P04-D04): a few answers, Sixth proposes Hubs
 * with reasons, the user approves, changes or removes each, and the rest is
 * optional and can be finished later from Today.
 */
export function OnboardingPage() {
  const navigate = useNavigate();
  const { announce } = useAnnouncer();
  const ob = usePersonal((s) => s.onboarding);
  const account = usePersonal((s) => s.account);
  const meId = usePersonal((s) => s.actingId);
  const kit = usePersonal((s) => kitOf(s, s.actingId));
  const prefs = usePersonal((s) => prefsOf(s, s.actingId));
  const invited = usePersonal((s) => s.members.filter((m) => m.status === 'invited'));
  const elapsed = useElapsed(ob.startedAt);
  const step = ob.step;
  const proposed = usePersonal((s) => s.onboarding.proposals) ?? NONE;
  const setProposed = (next: ProposedHub[] | ((p: ProposedHub[]) => ProposedHub[])) =>
    patch((s) => ({ ...s, onboarding: { ...s.onboarding, proposals: typeof next === 'function' ? next(s.onboarding.proposals ?? []) : next } }));
  const [addTpl, setAddTpl] = useState<HubTemplate | ''>('');
  const [invite, setInvite] = useState({ name: '', via: 'email' as 'email' | 'phone', contact: '', role: 'adult' as HouseholdRole });
  const [inviteErr, setInviteErr] = useState<string>();

  const templates = useMemo(() => {
    const fromIntents = INTENTS.filter((i) => ob.intents.includes(i.id)).flatMap((i) => i.templates);
    return Array.from(new Set([...fromIntents, ...templatesFromText(ob.note)]));
  }, [ob.intents, ob.note]);

  useEffect(() => {
    if (step >= 1 && proposed.length === 0) setProposed(proposeHubs(templates.length ? templates : ['household']));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const go = (n: number) => {
    patch((s) => ({ ...s, onboarding: { ...s.onboarding, step: n } }));
    announce(`Step ${n + 1} of ${STEPS.length}: ${STEPS[n]}`, { toast: false });
  };

  const toHubs = () => {
    setProposed(proposeHubs(templates.length ? templates : ['household']));
    go(1);
  };

  const kept = proposed.filter((h) => h.include && h.name.trim());
  const readiness = Math.round(
    (((ob.intents.length || ob.note.trim()) ? 1 : 0) + (kept.length ? 1 : 0) + (step >= 2 ? 1 : 0) + (step >= 3 ? 1 : 0) + (step >= 4 ? 1 : 0)) * 20,
  );

  const sendInvite = () => {
    const ok = invite.via === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invite.contact) : /^[\d\s()+-]{7,}$/.test(invite.contact);
    if (!invite.name.trim() || !ok) {
      setInviteErr(!invite.name.trim() ? 'Add their name.' : invite.via === 'email' ? 'Enter an email like sam@example.test.' : 'Enter a phone number like 555-0142.');
      return;
    }
    setInviteErr(undefined);
    const child = invite.role === 'child';
    members.create({ name: invite.name.trim(), role: invite.role, status: child ? 'active' : 'invited', invitedVia: child ? undefined : invite.via, contact: child ? undefined : invite.contact, invitedAt: new Date().toISOString(), simulated: child || undefined });
    announce(child ? `Added ${invite.name} as a simulated child account.` : `Invitation to ${invite.name} recorded — simulated, nothing was sent.`, { tone: 'good' });
    setInvite({ name: '', via: 'email', contact: '', role: 'adult' });
  };

  const finish = () => {
    createHubs(kept, meId, 'onboarding');
    patch((s) => ({
      ...s,
      onboarding: { ...s.onboarding, status: 'done', step: 4, finishedAt: new Date().toISOString() },
      notifications: [
        { id: `ntf_welcome_${Date.now()}`, kind: 'update', title: 'Your Hubs are ready', body: `${kept.map((k) => k.name).join(', ')} — change them any time in the Library.`, href: '/library', createdAt: new Date().toISOString(), read: false },
        ...s.notifications,
      ],
    }));
    announce(`Set up in ${mmss(elapsed)}. Here’s your Today.`, { tone: 'good' });
    navigate('/today');
  };

  const setPrefs = (p: Partial<Prefs>) => setPrefsFor(meId, p);

  return (
    <div className="min-h-dvh bg-bg">
      <header className="mx-auto flex max-w-[820px] items-center justify-between px-5 py-5 md:px-8">
        <SixthWordmark className="text-[24px] leading-none" />
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted" aria-live="off">
            <span className="font-mono tabular" data-testid="elapsed">
              {mmss(elapsed)}
            </span>{' '}
            · aim under 3:00
          </span>
          <ThemeToggle />
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[820px] px-5 pb-24 md:px-8">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>
              Step {step + 1} of {STEPS.length} · {STEPS[step]}
            </span>
            <span data-testid="readiness">{readiness}% ready</span>
          </div>
          <div role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={readiness} className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
            <div className="h-full rounded-full bg-accent transition-[width] duration-base" style={{ width: `${readiness}%` }} />
          </div>
          <ol aria-label="Setup steps" className="mt-1 hidden gap-4 text-xs sm:flex">
            {STEPS.map((s, n) => (
              <li key={s} aria-current={n === step ? 'step' : undefined} className={cn(n < step ? 'text-good-text' : n === step ? 'font-medium text-ink' : 'text-muted')}>
                {n < step ? '✓ ' : ''}
                {s}
              </li>
            ))}
          </ol>
          {elapsed > TARGET_SECONDS && step < 4 && <p className="text-xs text-warn-text">Taking a while? Everything after Your Hubs is optional — skip ahead and finish later.</p>}
        </div>

        {step === 0 && (
          <section aria-labelledby="ob-0" className="mt-8">
            <h1 id="ob-0" className="text-[28px] font-semibold tracking-[-0.03em] text-ink">
              Hi {account.name.split(' ')[0]}. What are you juggling?
            </h1>
            <p className="mt-1 text-[15px] text-ink-strong">Pick any that fit. Sixth uses this to propose your first Hubs.</p>
            <div role="group" aria-label="What you want help with" className="mt-5 flex flex-wrap gap-2">
              {INTENTS.map((i) => {
                const on = ob.intents.includes(i.id);
                return (
                  <button
                    key={i.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => patch((s) => ({ ...s, onboarding: { ...s.onboarding, intents: on ? s.onboarding.intents.filter((x) => x !== i.id) : [...s.onboarding.intents, i.id] } }))}
                    className={cn('min-h-11 rounded-full border px-4 text-[14px] transition-colors duration-quick', on ? 'border-accent bg-accent-subtle font-medium text-ink' : 'border-line bg-surface text-ink-strong hover:border-line-strong')}
                  >
                    {on && <span aria-hidden="true">✓ </span>}
                    {i.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-6">
              <Field label="Or say it in your own words (optional)" hint="For example: two kids in school, training for a 5K, and too many subscriptions.">
                {(p) => <Textarea {...p} rows={2} value={ob.note} onChange={(e) => patch((s) => ({ ...s, onboarding: { ...s.onboarding, note: e.target.value } }))} />}
              </Field>
            </div>
            <div className="mt-6 flex justify-end">
              <Button variant="primary" onClick={toHubs} disabled={!ob.intents.length && !ob.note.trim()}>
                Propose my Hubs
              </Button>
            </div>
          </section>
        )}

        {step === 1 && (
          <section aria-labelledby="ob-1" className="mt-8">
            <SixthAttribution />
            <div className="mt-1 flex items-center justify-between gap-2">
              <h1 id="ob-1" className="text-[28px] font-semibold tracking-[-0.03em] text-ink">
                Sixth suggests {proposed.length} Hub{proposed.length === 1 ? '' : 's'}
              </h1>
              <SimulatedTag>Simulated proposal</SimulatedTag>
            </div>
            <p className="mt-1 text-[15px] text-ink-strong">Rename, change what each includes, or remove it. Nothing is created until you continue.</p>
            {proposed.length === 0 ? <p className="mt-4 text-sm text-muted">No suggestions yet.</p> : <HubsReview hubs={proposed} onChange={setProposed} />}
            <div className="mt-4 flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1 text-[13px] text-ink-strong">
                Add another Hub
                <Select value={addTpl} onChange={(e) => setAddTpl(e.target.value as HubTemplate)} className="h-10 !w-[200px]">
                  <option value="">Choose…</option>
                  {(Object.keys(TEMPLATES) as HubTemplate[])
                    .filter((t) => !proposed.some((p) => p.template === t && p.include) || t === 'custom')
                    .map((t) => (
                      <option key={t} value={t}>
                        {TEMPLATES[t].name}
                      </option>
                    ))}
                </Select>
              </label>
              <Button
                size="sm"
                icon="plus"
                disabled={!addTpl}
                onClick={() => {
                  if (!addTpl) return;
                  const [h] = proposeHubs([addTpl]);
                  setProposed((p) => [...p.filter((x) => x.template !== addTpl || addTpl === 'custom'), { ...h, key: `${addTpl}-${Date.now()}` }]);
                  setAddTpl('');
                }}
              >
                Add
              </Button>
            </div>
            <div className="mt-8 flex items-center justify-between">
              <Button variant="quiet" onClick={() => go(0)}>
                Back
              </Button>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted">
                  {kept.length} of {proposed.length} kept
                </span>
                <Button variant="primary" disabled={!kept.length} onClick={() => go(2)}>
                  Approve {kept.length} Hub{kept.length === 1 ? '' : 's'}
                </Button>
              </div>
            </div>
          </section>
        )}

        {step === 2 && (
          <section aria-labelledby="ob-2" className="mt-8">
            <h1 id="ob-2" className="text-[28px] font-semibold tracking-[-0.03em] text-ink">
              Make it yours
            </h1>
            <p className="mt-1 text-[15px] text-ink-strong">Optional. You can change all of this later in Brand kit and Settings.</p>
            <div className="mt-5">
              <div className="text-[13px] font-medium text-ink-strong">Colours</div>
              <div role="radiogroup" aria-label="Starting brand kit" className="mt-2 flex flex-wrap gap-2">
                {PRESETS.map((p) => {
                  const on = kit.presetId === p.presetId;
                  return (
                    <button
                      key={p.presetId}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setKitFor(meId, { ...p })}
                      className={cn('flex min-h-11 items-center gap-2 rounded-input border px-3 text-[14px]', on ? 'border-accent bg-accent-subtle font-medium text-ink' : 'border-line bg-surface text-ink-strong')}
                    >
                      <span aria-hidden="true" className="h-4 w-4 rounded-full" style={{ background: p.primary }} />
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-2">
              <span className="text-[13px] font-medium text-ink-strong">How often should Sixth get your attention?</span>
              <Segmented
                label="Attention"
                value={prefs.attention}
                onChange={(v) => setPrefs({ attention: v })}
                options={[
                  { value: 'quiet', label: 'Quiet' },
                  { value: 'balanced', label: 'Balanced' },
                  { value: 'proactive', label: 'Proactive' },
                ]}
              />
            </div>
            <div className="mt-6 flex flex-col gap-2">
              <span className="text-[13px] font-medium text-ink-strong">Sixth’s tone</span>
              <Segmented
                label="Tone"
                value={kit.tone}
                onChange={(v) => setKitFor(meId, { ...kit, tone: v })}
                options={[
                  { value: 'calm', label: 'Calm' },
                  { value: 'direct', label: 'Direct' },
                  { value: 'warm', label: 'Warm' },
                ]}
              />
            </div>
            <div className="mt-8 flex items-center justify-between">
              <Button variant="quiet" onClick={() => go(1)}>
                Back
              </Button>
              <div className="flex gap-2">
                <Button variant="quiet" onClick={() => go(3)}>
                  Skip
                </Button>
                <Button variant="primary" onClick={() => go(3)}>
                  Continue
                </Button>
              </div>
            </div>
          </section>
        )}

        {step === 3 && (
          <section aria-labelledby="ob-3" className="mt-8">
            <h1 id="ob-3" className="text-[28px] font-semibold tracking-[-0.03em] text-ink">
              Who do you live with?
            </h1>
            <p className="mt-1 text-[15px] text-ink-strong">Optional. Invitations are direct — there’s no public profile or search. Nothing is sent from this prototype.</p>
            <div className="mt-5 grid gap-3 rounded-card border border-line bg-surface p-4 sm:grid-cols-2">
              <Field label="Name">{(p) => <Input {...p} value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} placeholder="Sam Rivera" />}</Field>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-ink-strong">Role</span>
                <Segmented
                  label="Role"
                  value={invite.role}
                  onChange={(v) => setInvite({ ...invite, role: v })}
                  options={[
                    { value: 'adult', label: 'Adult' },
                    { value: 'child', label: 'Child (simulated)' },
                  ]}
                />
              </div>
              {invite.role === 'adult' && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-ink-strong">Invite by</span>
                    <Segmented
                      label="Invite by"
                      value={invite.via}
                      onChange={(v) => setInvite({ ...invite, via: v })}
                      options={[
                        { value: 'email', label: 'Email' },
                        { value: 'phone', label: 'Phone' },
                      ]}
                    />
                  </div>
                  <Field label={invite.via === 'email' ? 'Email' : 'Phone'} error={inviteErr}>
                    {(p) => <Input {...p} value={invite.contact} onChange={(e) => setInvite({ ...invite, contact: e.target.value })} placeholder={invite.via === 'email' ? 'sam@example.test' : '555-0142'} />}
                  </Field>
                </>
              )}
              {invite.role === 'child' && <p className="text-[13px] text-muted sm:col-span-2">Child accounts are simulated: no real minor account, email or phone. An adult approves what they add to shared Hubs.</p>}
              {invite.role === 'child' && inviteErr && <p className="text-[13px] text-bad-text">{inviteErr}</p>}
              <div className="sm:col-span-2">
                <Button size="sm" icon="plus" onClick={sendInvite}>
                  {invite.role === 'child' ? 'Add simulated child' : 'Record invitation'}
                </Button>
              </div>
            </div>
            {invited.length > 0 && (
              <ul role="list" aria-label="Pending invitations" className="mt-3 flex flex-col gap-1 text-[13px] text-ink-strong">
                {invited.map((m) => (
                  <li key={m.id} className="flex items-center gap-2">
                    <Icon name={m.invitedVia === 'phone' ? 'phone' : 'inbox'} size={15} className="text-muted" />
                    {m.name} · invited by {m.invitedVia} (simulated)
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 flex items-center justify-between">
              <Button variant="quiet" onClick={() => go(2)}>
                Back
              </Button>
              <div className="flex gap-2">
                <Button variant="quiet" onClick={() => go(4)}>
                  Skip
                </Button>
                <Button variant="primary" onClick={() => go(4)}>
                  Continue
                </Button>
              </div>
            </div>
          </section>
        )}

        {step === 4 && (
          <section aria-labelledby="ob-4" className="mt-8">
            <h1 id="ob-4" className="text-[28px] font-semibold tracking-[-0.03em] text-ink">
              Ready when you are
            </h1>
            <p className="mt-1 text-[15px] text-ink-strong">Sixth will create these Hubs with a couple of starter items you can delete.</p>
            <ul role="list" aria-label="Hubs to create" className="mt-4 flex flex-col gap-2">
              {kept.map((h) => (
                <li key={h.key} className="flex items-center gap-3 rounded-input border border-line bg-surface px-3 py-2.5">
                  <Icon name="hub" size={18} className="text-accent" />
                  <span className="flex-1 text-[14px] font-medium text-ink">{h.name}</span>
                  <span className="text-xs text-muted">{h.context === 'household' ? 'Shared with household' : 'Just you'}</span>
                </li>
              ))}
            </ul>
            {kept.length === 0 && (
              <p role="alert" className="mt-3 text-sm text-bad-text">
                No Hubs kept. Go back and keep at least one.
              </p>
            )}
            <p className="mt-4 text-xs text-muted">Still to do later (from Today): follow a topic, import a schedule{invited.length ? '' : ', invite your household'}.</p>
            <div className="mt-8 flex items-center justify-between">
              <Button variant="quiet" onClick={() => go(proposed.length ? 3 : 0)}>
                Back
              </Button>
              <Button variant="primary" disabled={!kept.length} onClick={finish}>
                Create my Today
              </Button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

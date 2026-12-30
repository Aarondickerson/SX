import { useEffect, useState } from 'react';
import { Field, IllustrativePrice, Input, Page, PageHeader, SixthAttribution, Toggle } from '@px/design-system';
import type { UsageEvent } from '@px/intelligence-adapter';
import { businessIntelligence } from '../../config/intelligence';
import { editDraft } from '../../domain/actions';
import { useCan } from '../../hooks/access';
import { fmtDateTime } from '../../components/Page';
import { PendingChanges, capLabel } from '../../components/PendingChanges';
import { useEditing } from './Configuration';

function useUsage(): UsageEvent[] {
  const [events, setEvents] = useState(() => businessIntelligence.usage());
  useEffect(() => businessIntelligence.subscribe(() => setEvents([...businessIntelligence.usage()])), []);
  return events;
}

export function WorkspaceSettingsPage() {
  const cfg = useEditing();
  const canEdit = useCan('business.config.commit').allowed;
  const usage = useUsage();
  const total = usage.reduce((n, e) => n + e.units, 0);
  const shortOk = /^[A-Za-z0-9]{1,4}$/.test(cfg.brand.short);

  return (
    <Page width="reading">
      <PageHeader title="Workspace settings" description="Name, location and notifications for this workspace." />
      <PendingChanges />

      <fieldset disabled={!canEdit} className="flex flex-col gap-4">
        <legend className="mb-2 text-[17px] font-semibold text-ink">Identity</legend>
        <Field label="Workspace name" error={cfg.brand.name.trim() ? undefined : 'A workspace needs a name.'}>
          {(p) => <Input {...p} value={cfg.brand.name} onChange={(e) => editDraft((c) => ({ ...c, brand: { ...c.brand, name: e.target.value } }))} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
          <Field label="Initials" hint="1–4 letters for the mark" error={shortOk ? undefined : 'Use 1 to 4 letters or numbers.'}>
            {(p) => <Input {...p} value={cfg.brand.short} maxLength={4} onChange={(e) => editDraft((c) => ({ ...c, brand: { ...c.brand, short: e.target.value.toUpperCase() } }))} />}
          </Field>
          <Field label="Location label">
            {(p) => <Input {...p} value={cfg.brand.location} onChange={(e) => editDraft((c) => ({ ...c, brand: { ...c.brand, location: e.target.value } }))} />}
          </Field>
        </div>
        <Toggle
          label="Notify owners about overdue follow-ups"
          description="Each owner sees their overdue follow-ups in Notifications until they're done. In-app only. PX-01 sends no email or text messages."
          checked={cfg.preferences.notifyOverdue}
          onChange={(v) => editDraft((c) => ({ ...c, preferences: { ...c.preferences, notifyOverdue: v } }))}
        />
      </fieldset>

      <section aria-labelledby="wl" className="flex flex-col gap-2 text-sm">
        <h2 id="wl" className="text-[17px] font-semibold text-ink">
          White-label disclosure
        </h2>
        <p className="text-ink-strong">
          Staff see {cfg.brand.name}. Sixth is named only where it speaks or acts, with its own attribution (<SixthAttribution />
          ), so people can always tell its suggestions from their colleagues' work.
        </p>
      </section>

      <section aria-labelledby="use" className="flex flex-col gap-2">
        <h2 id="use" className="text-[17px] font-semibold text-ink">
          Sixth usage this session
        </h2>
        <p className="text-sm text-muted">
          Prices are illustrative. Nothing is billed in this prototype. <IllustrativePrice amount={`$${(total / 100).toFixed(2)}`} period="this session" />
        </p>
        {usage.length ? (
          <ul className="divide-y divide-line rounded-card border border-line bg-surface px-4 text-sm">
            {[...usage].reverse().map((e, i) => (
              <li key={`${e.at}-${i}`} className="flex justify-between gap-3 py-2">
                <span>{capLabel(e.capabilityId)}</span>
                <span className="font-mono text-xs text-muted tabular">
                  {fmtDateTime.format(new Date(e.at))} · {e.units} unit{e.units === 1 ? '' : 's'} · {e.display}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No confirmed Sixth actions yet. Proposals that are not confirmed are not counted.</p>
        )}
      </section>
    </Page>
  );
}

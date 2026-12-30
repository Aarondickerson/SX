import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Button, ConfirmDialog, Field, Page, PageHeader, Segmented, Select, Status, Toggle, WriteStatus } from '@px/design-system';
import { DUE_LABEL, MODULE_INFO, SIXTH_CAPABILITY_IDS, TERM_PACKS } from '../../data/config';
import { useBusiness } from '../../data/store';
import type { DefaultDue, OptionalModule, WorkspaceConfig } from '../../data/types';
import { editDraft, revertTo } from '../../domain/actions';
import { useActor, useCan } from '../../hooks/access';
import { useWrite } from '../../hooks/io';
import { fmtDateTime } from '../../components/Page';
import { PendingChanges, capLabel } from '../../components/PendingChanges';

/** The configuration being edited: the draft if one exists, else the committed one. */
export function useEditing(): WorkspaceConfig {
  return useBusiness((s) => s.draft ?? s.config);
}

function Group({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-1">
      <h2 id={id} className="text-[17px] font-semibold text-ink">
        {title}
      </h2>
      {description && <p className="mb-2 text-sm text-muted">{description}</p>}
      <div className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">{children}</div>
    </section>
  );
}

export function ConfigurationPage() {
  const cfg = useEditing();
  const committed = useBusiness((s) => s.config);
  const versions = useBusiness((s) => s.versions);
  const canEdit = useCan('business.config.commit').allowed;
  const actor = useActor();
  const write = useWrite();
  const { hash } = useLocation();
  const [restoring, setRestoring] = useState<number | null>(null);
  useEffect(() => {
    if (hash === '#review') document.getElementById('review')?.scrollIntoView({ block: 'start' });
  }, [hash]);

  const setModule = (m: OptionalModule, v: boolean) => editDraft((c) => ({ ...c, modules: { ...c.modules, [m]: v } }));
  const changed = (a: unknown, b: unknown) => (a !== b ? <Status tone="warn">Changed</Status> : null);

  return (
    <Page width="reading">
      <PageHeader title="Configuration" description="Choose what this workspace uses. Changes are drafted, can be previewed across the app, and apply only when committed." />
      <PendingChanges />

      <fieldset disabled={!canEdit} className="flex flex-col gap-8 disabled:opacity-90">
        <Group id="g-modules" title="Modules" description="Turning a module off hides it from navigation for everyone. Its data is kept and comes back if you turn it on.">
          {(Object.keys(MODULE_INFO) as OptionalModule[]).map((m) => (
            <div key={m} className="py-1.5">
              <Toggle label={MODULE_INFO[m].label} description={`${MODULE_INFO[m].adds} (${MODULE_INFO[m].requirement})`} checked={cfg.modules[m]} onChange={(v) => setModule(m, v)} />
              {changed(cfg.modules[m], committed.modules[m])}
            </div>
          ))}
          <div className="py-3 text-xs text-muted">Always on: Today, {cfg.terms.customers}, Inquiries, Tasks & follow-ups. Campaigns and Service requests are deferred in this prototype.</div>
        </Group>

        <Group id="g-sixth" title="Sixth" description="What Sixth may propose here. Every action still waits for a person to confirm it.">
          <div className="py-1.5">
            <Toggle label="Sixth assistance" description="Off removes the Sixth panel and briefing. All manual controls keep working." checked={cfg.sixth.enabled} onChange={(v) => editDraft((c) => ({ ...c, sixth: { ...c.sixth, enabled: v } }))} />
            {changed(cfg.sixth.enabled, committed.sixth.enabled)}
          </div>
          {SIXTH_CAPABILITY_IDS.map((id) => (
            <div key={id} className="py-1.5 pl-4">
              <Toggle
                label={capLabel(id)}
                description={!cfg.sixth.enabled ? 'Sixth is off, so this has no effect.' : 'Sixth may propose this.'}
                checked={cfg.sixth.capabilities[id] !== false}
                onChange={(v) => editDraft((c) => ({ ...c, sixth: { ...c.sixth, capabilities: { ...c.sixth.capabilities, [id]: v } } }))}
              />
              {changed(cfg.sixth.capabilities[id], committed.sixth.capabilities[id])}
            </div>
          ))}
        </Group>

        <Group id="g-prefs" title="Preferences">
          <div className="py-3">
            <Field label="Default due time for new follow-ups">
              {(p) => (
                <Select {...p} value={cfg.preferences.defaultDue} onChange={(e) => editDraft((c) => ({ ...c, preferences: { ...c.preferences, defaultDue: e.target.value as DefaultDue } }))}>
                  {Object.entries(DUE_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
          <div className="py-1.5">
            <Toggle label="Show today's schedule on Today" checked={cfg.preferences.todaySchedule} onChange={(v) => editDraft((c) => ({ ...c, preferences: { ...c.preferences, todaySchedule: v } }))} />
          </div>
          <div className="py-1.5">
            <Toggle label="Show new inquiries on Today" checked={cfg.preferences.todayInquiries} onChange={(v) => editDraft((c) => ({ ...c, preferences: { ...c.preferences, todayInquiries: v } }))} />
          </div>
        </Group>

        <Group id="g-terms" title="Terminology" description="The industry pack sets the words used across the app.">
          <div className="py-3">
            <Segmented
              label="Terminology pack"
              value={cfg.terms.pack}
              onChange={(pack) => editDraft((c) => ({ ...c, terms: { pack, ...TERM_PACKS[pack] } }))}
              options={[
                { value: 'dental', label: 'Dental: Patients' },
                { value: 'core', label: 'General: Customers' },
              ]}
            />
          </div>
        </Group>
      </fieldset>

      <section aria-labelledby="g-history" className="flex flex-col gap-2">
        <h2 id="g-history" className="text-[17px] font-semibold text-ink">
          Version history
        </h2>
        <ol className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
          {[...versions].reverse().map((v, i) => (
            <li key={v.version} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <div className="text-sm font-medium text-ink">
                  Version {v.version} {i === 0 && <Status tone="good">Current</Status>}
                </div>
                <div className="text-xs text-muted">
                  {fmtDateTime.format(new Date(v.at))} · {v.by}
                </div>
                <ul className="mt-1 list-disc pl-5 text-xs text-ink-strong">
                  {v.changes.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              {i > 0 && canEdit && (
                <Button size="sm" onClick={() => setRestoring(v.version)}>
                  Restore
                </Button>
              )}
            </li>
          ))}
        </ol>
        <WriteStatus phase={write.phase} onRetry={write.retry} />
      </section>
      <ConfirmDialog
        open={restoring !== null}
        title={`Restore version ${restoring}?`}
        description="Saves a new version with those settings and discards any pending draft. History is kept."
        confirmLabel="Restore version"
        onCancel={() => setRestoring(null)}
        onConfirm={() => {
          const v = restoring;
          setRestoring(null);
          if (v !== null) void write.run(() => (revertTo(v, actor.name), true), { success: `Restored version ${v}` });
        }}
      />
    </Page>
  );
}

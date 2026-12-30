import { useState, useSyncExternalStore } from 'react';
import { Button, ConfirmDialog, SectionHeading, Segmented, SimulatedTag, Toggle, useAnnouncer, useTheme, type ThemeMode } from '@px/design-system';
import { businessIntelligence, PMS_SOURCE } from '../config/intelligence';
import { businessStore, useBusiness } from '../data/store';

/** Prototype controls: theme, seed reset, simulated outage and source availability. */
export function PrototypeDataPage() {
  const { announce } = useAnnouncer();
  const { mode, setMode } = useTheme();
  const counts = useBusiness((s) => ({ customers: s.customers.length, tasks: s.tasks.length, inquiries: s.inquiries.length, appointments: s.appointments.length }));
  const outage = useSyncExternalStore(businessIntelligence.subscribe, businessIntelligence.isOutage);
  const pms = useSyncExternalStore(businessIntelligence.subscribe, () => businessIntelligence.isSourceAvailable(PMS_SOURCE));
  const [confirming, setConfirming] = useState(false);
  const meta = businessStore.meta();

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-8 px-5 py-7 md:px-8">
      <header>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-ink">Prototype data</h1>
        <p className="mt-1 text-sm text-muted">
          Synthetic data only, stored in this browser under <code className="font-mono text-[12px]">{businessStore.namespace}</code>.
        </p>
      </header>

      <section aria-labelledby="theme" className="flex flex-col gap-3">
        <SectionHeading id="theme" title="Theme" />
        <Segmented<ThemeMode>
          label="Theme"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'light', label: 'Light', icon: 'sun' },
            { value: 'dark', label: 'Dark', icon: 'moon' },
            { value: 'system', label: 'System' },
          ]}
        />
      </section>

      <section aria-labelledby="sim" className="flex flex-col gap-2">
        <SectionHeading id="sim" title="Simulation" action={<SimulatedTag />} />
        <Toggle label="Sixth outage" description="Sixth stops proposing; every manual control keeps working." checked={outage} onChange={(v) => { businessIntelligence.setOutage(v); announce(v ? 'Simulated Sixth outage on' : 'Sixth is back', { toast: true }); }} />
        <Toggle label="Practice system reachable" description="Turn off to see the source-unavailable path for appointment requests." checked={pms} onChange={(v) => businessIntelligence.setSourceAvailable(PMS_SOURCE, v)} />
      </section>

      <section aria-labelledby="seed" className="flex flex-col gap-3">
        <SectionHeading id="seed" title="Seed data" />
        <p className="text-sm text-ink-strong">
          {counts.customers} customers, {counts.inquiries} inquiries, {counts.tasks} tasks, {counts.appointments} appointments. Seeded{' '}
          {new Date(meta.seededAt).toLocaleString()}.
        </p>
        <div>
          <Button variant="danger" icon="refresh" onClick={() => setConfirming(true)}>
            Reset to seed data
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={confirming}
        title="Reset Business prototype data?"
        description="This replaces everything you've changed in the Business prototype with the original synthetic seed. Personal prototype data is not affected."
        confirmLabel="Reset data"
        tone="danger"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          businessStore.reset();
          setConfirming(false);
          announce('Business prototype data reset to seed.', { tone: 'good' });
        }}
      />
    </div>
  );
}

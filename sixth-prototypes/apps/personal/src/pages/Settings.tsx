import { useState, useSyncExternalStore } from 'react';
import { Button, ConfirmDialog, SectionHeading, Segmented, Select, SimulatedTag, Toggle, useAnnouncer, useTheme, type ThemeMode } from '@px/design-system';
import { personalIntelligence, WASTE_SOURCE } from '../config/intelligence';
import { personalStore, usePersonal } from '../data/store';

/** Settings plus prototype controls: theme, acting member, simulation switches and seed reset. */
export function SettingsPage() {
  const { announce } = useAnnouncer();
  const { mode, setMode } = useTheme();
  const s = usePersonal((x) => x);
  const outage = useSyncExternalStore(personalIntelligence.subscribe, personalIntelligence.isOutage);
  const waste = useSyncExternalStore(personalIntelligence.subscribe, () => personalIntelligence.isSourceAvailable(WASTE_SOURCE));
  const [confirming, setConfirming] = useState(false);
  const meta = personalStore.meta();

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-9 px-5 pb-24 pt-8 md:px-10 md:pt-12">
      <header>
        <h1 className="text-[32px] font-semibold tracking-[-0.03em] text-ink">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Prototype data is synthetic and stays in this browser under <code className="font-mono text-[12px]">{personalStore.namespace}</code>.
        </p>
      </header>

      <section aria-labelledby="appearance" className="flex flex-col gap-3">
        <SectionHeading id="appearance" title="Appearance" />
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

      <section aria-labelledby="acting" className="flex flex-col gap-3">
        <SectionHeading id="acting" title="Use the prototype as" action={<SimulatedTag />} />
        <Select
          aria-label="Household member"
          value={s.profile.id}
          onChange={(e) => {
            const id = e.target.value;
            personalStore.setState((x) => ({ ...x, profile: { ...x.profile, id, name: x.members.find((m) => m.id === id)?.name ?? x.profile.name } }));
            announce(`Now using the prototype as ${s.members.find((m) => m.id === id)?.name}`, { toast: true });
          }}
          className="max-w-xs"
        >
          {s.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.role === 'owner' ? 'owner' : m.role === 'child' ? 'child, simulated' : 'adult'})
            </option>
          ))}
        </Select>
        <p className="text-xs text-muted">Private records stay with their owner; switching shows what each person would see.</p>
      </section>

      <section aria-labelledby="sim" className="flex flex-col gap-2">
        <SectionHeading id="sim" title="Simulation" action={<SimulatedTag />} />
        <Toggle label="Sixth outage" description="Sixth stops proposing; Hubs, Today and every manual control keep working." checked={outage} onChange={(v) => { personalIntelligence.setOutage(v); announce(v ? 'Simulated Sixth outage on' : 'Sixth is back', { toast: true }); }} />
        <Toggle label="City waste schedule reachable" description="Turn off to see the source-unavailable path for schedule imports." checked={waste} onChange={(v) => personalIntelligence.setSourceAvailable(WASTE_SOURCE, v)} />
      </section>

      <section aria-labelledby="seed" className="flex flex-col gap-3">
        <SectionHeading id="seed" title="Prototype data" />
        <p className="text-sm text-ink-strong">
          {s.records.length} records in {s.hubs.length} Hubs, {s.members.length} household members. Seeded {new Date(meta.seededAt).toLocaleString()}.
        </p>
        <div>
          <Button variant="danger" icon="refresh" onClick={() => setConfirming(true)}>
            Reset to seed data
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={confirming}
        title="Reset Personal prototype data?"
        description="This replaces everything you've changed in the Personal prototype with the original synthetic seed. Business prototype data is not affected."
        confirmLabel="Reset data"
        tone="danger"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          personalStore.reset();
          setConfirming(false);
          announce('Personal prototype data reset to seed.', { tone: 'good' });
        }}
      />
    </div>
  );
}

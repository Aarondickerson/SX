import { useState, useSyncExternalStore } from 'react';
import { faults } from '@px/prototype-data';
import { OPS, loadOp } from '../hooks/io';
import { Button, ConfirmDialog, Field, PageHeader, Segmented, Select, SimulatedTag, Toggle, useAnnouncer, useTheme, type ThemeMode } from '@px/design-system';
import { SectionTitle } from '../components/SectionTitle';
import { businessIntelligence, PMS_SOURCE } from '../config/intelligence';
import { businessStore, useBusiness, useConfig } from '../data/store';
import { addSample } from '../data/samples';
import { ReadingPage } from '../components/Page';

const DRILLS = [
  { op: OPS.save, label: 'Fail the next save' },
  { op: OPS.pms, label: 'Fail the next practice-system call' },
];

/** Prototype controls: theme, seed reset, simulated outage and source availability. */
export function PrototypeDataPage() {
  const { announce } = useAnnouncer();
  const { mode, setMode } = useTheme();
  const counts = useBusiness((s) => ({ customers: s.customers.length, tasks: s.tasks.length, inquiries: s.inquiries.length, appointments: s.appointments.length }));
  const outage = useSyncExternalStore(businessIntelligence.subscribe, businessIntelligence.isOutage);
  const pms = useSyncExternalStore(businessIntelligence.subscribe, () => businessIntelligence.isSourceAvailable(PMS_SOURCE));
  const [confirming, setConfirming] = useState(false);
  const [armed, setArmed] = useState(0);
  const [slow, setSlow] = useState(faults.latency > 350);
  const terms = useConfig().terms;
  const pages = [
    { key: 'today', label: 'Today' },
    { key: 'customers', label: terms.customers },
    { key: 'inquiries', label: 'Inquiries' },
    { key: 'tasks', label: 'Tasks & follow-ups' },
    { key: 'schedule', label: 'Schedule' },
    { key: 'activity', label: 'Activity' },
    { key: 'reports', label: 'Reports' },
  ];
  const [loadPage, setLoadPage] = useState('customers');
  const loadLabel = pages.find((p) => p.key === loadPage)?.label ?? loadPage;
  const meta = businessStore.meta();

  return (
    <ReadingPage>
      <PageHeader
        title="Prototype data"
        description={
          <>
            Synthetic data only, stored in this browser under <code className="font-mono text-micro">{businessStore.namespace}</code>.
          </>
        }
      />

      <section aria-labelledby="theme" className="flex flex-col gap-3">
        <SectionTitle id="theme" title="Theme" />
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
        <SectionTitle id="sim" title="Simulation" action={<SimulatedTag />} />
        <Toggle label="Sixth outage" description="Sixth stops proposing; every manual control keeps working." checked={outage} onChange={(v) => { businessIntelligence.setOutage(v); announce(v ? 'Simulated Sixth outage on' : 'Sixth is back', { toast: true }); }} />
        <Toggle label="Practice system reachable" description="Turn off to see the source-unavailable path for appointment requests." checked={pms} onChange={(v) => businessIntelligence.setSourceAvailable(PMS_SOURCE, v)} />
      </section>

      <section aria-labelledby="drills" className="flex flex-col gap-3">
        <SectionTitle id="drills" title="Failure drills" action={<SimulatedTag />} />
        <p className="text-sm text-muted">
          Arm a one-time failure, then try the action. Nothing changes when it fails, and Retry works. Armed failures and the simulation switches above last until you reload the page or reset.
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Page to fail">
            {(p) => (
              <Select {...p} value={loadPage} onChange={(e) => setLoadPage(e.target.value)} className="w-[200px]">
                {pages.map((pg) => (
                  <option key={pg.key} value={pg.key}>
                    {pg.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button
            onClick={() => {
              faults.failNext(loadOp(loadPage));
              setArmed((n) => n + 1);
              announce(`Armed: the next ${loadLabel} load fails`, { toast: true });
            }}
          >
            Fail the next {loadLabel} load
            {faults.pending(loadOp(loadPage)) > 0 && <span className="font-mono text-xs text-muted"> ×{faults.pending(loadOp(loadPage))}</span>}
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {DRILLS.map((d) => (
            <Button
              key={d.op}
              onClick={() => {
                faults.failNext(d.op);
                setArmed((n) => n + 1);
                announce(`Armed: ${d.label.toLowerCase()}`, { toast: true });
              }}
            >
              {d.label}
              {faults.pending(d.op) > 0 && <span className="font-mono text-xs text-muted"> ×{faults.pending(d.op)}</span>}
            </Button>
          ))}
          <Button
            variant="quiet"
            onClick={() => {
              faults.clear();
              setArmed(0);
              announce('Cleared armed failures', { toast: true });
            }}
          >
            Clear armed failures
          </Button>
        </div>
        <span className="sr-only" aria-live="polite">
          {armed} failure{armed === 1 ? '' : 's'} armed
        </span>
        <Toggle
          label="Slow network"
          description="Adds about 1.5 seconds to every load and save so loading states are visible."
          checked={slow}
          onChange={(v) => {
            faults.setLatency(v ? 1500 : 350);
            setSlow(v);
          }}
        />
      </section>

      <section aria-labelledby="seed" className="flex flex-col gap-3">
        <SectionTitle id="seed" title="Seed data" />
        <p className="text-sm text-ink-strong">
          {counts.customers} people, {counts.inquiries} inquiries, {counts.tasks} tasks, {counts.appointments} appointments. Seeded{' '}
          {new Date(meta.seededAt).toLocaleString()}.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              businessStore.setState((x) => addSample(x, 'heavy'));
              announce('Added a heavy sample: 300 people, 120 inquiries, 240 follow-ups and 600 activity entries.', { tone: 'good' });
            }}
          >
            Add a heavy sample
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              businessStore.setState((x) => addSample(x, 'long'));
              announce('Added a long-label sample: one person, inquiry, follow-up and note with very long names and references.', { tone: 'good' });
            }}
          >
            Add a long-label sample
          </Button>
          <Button variant="danger" icon="refresh" onClick={() => setConfirming(true)}>
            Reset to seed data
          </Button>
        </div>
        <p className="text-caption text-muted">Samples are synthetic and stay until you reset. Adding one twice adds nothing new.</p>
      </section>

      <ConfirmDialog
        open={confirming}
        title="Reset Business prototype data?"
        description="This replaces everything you've changed in the Business prototype with the original synthetic seed. Simulated outages and armed failures are cleared too. Personal prototype data is not affected."
        confirmLabel="Reset data"
        tone="danger"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          businessStore.reset();
          faults.clear();
          businessIntelligence.setOutage(false);
          businessIntelligence.setSourceAvailable(PMS_SOURCE, true);
          setArmed(0);
          setConfirming(false);
          announce('Business prototype data reset to seed.', { tone: 'good' });
        }}
      />
    </ReadingPage>
  );
}

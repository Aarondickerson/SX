import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, ConfirmDialog, IconButton, PermissionNote, SectionHeading, Segmented, Select, SimulatedTag, Toggle, useAnnouncer, useTheme, type ThemeMode } from '@px/design-system';
import { roleLabel } from '../config/capabilities';
import { SOURCES } from '../config/fixtures';
import { setSimulation } from '../config/intelligence';
import { isAdult, loadDemo, memories, patch, personalStore, prefsOf, resetToFresh, setPrefsFor, usePersonal } from '../data/store';
import type { Prefs } from '../data/types';
import { useMe } from '../shell/PersonalShell';
import { Page, PageHeader } from '../ui/Page';

function SourceToggle({ label }: { label: string }) {
  const offline = usePersonal((s) => s.sim.offline);
  return (
    <Toggle
      label={label}
      description="Turn off to see the source-unavailable path. Kept after a reload."
      checked={!offline.includes(label)}
      onChange={(v) => setSimulation({ offline: v ? offline.filter((x) => x !== label) : [...offline, label] })}
    />
  );
}

/** Settings and prototype controls: theme, attention, memory, acting member, simulation switches and reset. */
export function SettingsPage() {
  const navigate = useNavigate();
  const { announce } = useAnnouncer();
  const { mode, setMode } = useTheme();
  const me = useMe();
  const s = usePersonal((x) => x);
  const outage = s.sim.outage;
  const [confirming, setConfirming] = useState<null | 'fresh' | 'demo'>(null);
  const meta = personalStore.meta();
  const prefs = prefsOf(s, me.id);
  const setPrefs = (p: Partial<Prefs>) => setPrefsFor(me.id, p);
  const adult = isAdult(me);
  const mine = s.memories.filter((m) => m.ownerId === me.id || m.scope === 'household');

  return (
    <Page>
      <PageHeader eyebrow="Settings" title="Settings" intro={<>Prototype data is synthetic and stays in this browser, under the storage prefix <code className="font-mono text-[12px]">{personalStore.namespace}</code></>} />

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
        <p className="text-xs text-muted">Colours, fonts and Sixth’s tone live in Brand kit.</p>
      </section>

      <section aria-labelledby="attention" className="flex flex-col gap-3">
        <SectionHeading id="attention" title="Sixth and your attention" />
        <Segmented
          label="Attention"
          value={prefs.attention}
          onChange={(v) => { setPrefs({ attention: v }); announce(`Attention set to ${v}.`); }}
          options={[
            { value: 'quiet', label: 'Quiet' },
            { value: 'balanced', label: 'Balanced' },
            { value: 'proactive', label: 'Proactive' },
          ]}
        />
        <p className="text-xs text-muted">Quiet hides update notifications; attention items (approvals, usage) always show. These are your own settings; others in the household keep theirs.</p>
        <Toggle label="Let Sixth read my journal" description="Off by default. When off, journal entries are never used for suggestions." checked={prefs.sixthReadsJournal} onChange={(v) => setPrefs({ sixthReadsJournal: v })} />
      </section>

      <section aria-labelledby="memory" className="flex flex-col gap-2">
        <SectionHeading id="memory" title="What Sixth remembers" />
        {mine.length === 0 ? (
          <p className="text-sm text-muted">Nothing remembered.</p>
        ) : (
          <ul role="list" className="divide-y divide-line rounded-card border border-line bg-surface">
            {mine.map((m) => (
              <li key={m.id} className="flex items-center gap-2 px-3 py-1">
                <span className="flex-1 text-[14px] text-ink">
                  {m.text} <span className="text-xs text-muted">· {m.scope}</span>
                </span>
                <IconButton icon="trash" label={`Forget “${m.text}”`} onClick={() => { memories.remove(m.id); announce('Forgotten.'); }} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="acting" id="acting" className="flex flex-col gap-3">
        <SectionHeading id="acting-h" title="Use the prototype as" action={<SimulatedTag />} />
        <Select
          aria-label="Household member"
          value={s.actingId}
          onChange={(e) => {
            const id = e.target.value;
            patch({ actingId: id });
            announce(`Now using the prototype as ${s.members.find((m) => m.id === id)?.name}.`, { toast: true });
          }}
          className="max-w-xs"
        >
          {s.members
            .filter((m) => m.status === 'active')
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({roleLabel(m)})
              </option>
            ))}
        </Select>
        <p className="text-xs text-muted">Shows what each person would see: private records stay with their owner, and a simulated child can’t invite people or see billing.</p>
      </section>

      {adult ? (
        <section aria-labelledby="sim" className="flex flex-col gap-2">
          <SectionHeading id="sim" title="Simulation" action={<SimulatedTag />} />
          <Toggle
            label="Sixth outage"
            description="Sixth stops proposing; Hubs, Today and every manual control keep working. Kept after a reload."
            checked={outage}
            onChange={(v) => {
              setSimulation({ outage: v });
              announce(v ? 'Simulated Sixth outage on.' : 'Sixth is back.', { toast: true });
            }}
          />
          {SOURCES.map((src) => (
            <SourceToggle key={src} label={src} />
          ))}
        </section>
      ) : (
        <section aria-label="Household settings" className="flex flex-col gap-2">
          <PermissionNote role="child (simulated)" what="Household settings, simulation switches and resetting the prototype" />
          <p className="text-xs text-muted">Switch back to an adult above to change these.</p>
        </section>
      )}

      {adult && <section aria-labelledby="seed" className="flex flex-col gap-3">
        <SectionHeading id="seed" title="Prototype data" />
        <p className="text-sm text-ink-strong">
          {s.records.length} records in {s.hubs.length} Hubs, {s.members.length} household members. Seeded {new Date(meta.seededAt).toLocaleString()}.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="danger" icon="refresh" onClick={() => setConfirming('fresh')}>
            Start over from onboarding
          </Button>
          <Button icon="refresh" onClick={() => setConfirming('demo')}>
            Load the demo household
          </Button>
        </div>
      </section>}

      <ConfirmDialog
        open={!!confirming}
        title={confirming === 'fresh' ? 'Start over?' : 'Load the demo household?'}
        description={
          confirming === 'fresh'
            ? 'Deletes everything in the Personal prototype and returns to account creation. Business prototype data is not affected.'
            : 'Replaces everything in the Personal prototype with the synthetic demo household. Business prototype data is not affected.'
        }
        confirmLabel={confirming === 'fresh' ? 'Start over' : 'Load demo'}
        tone="danger"
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          if (confirming === 'fresh') {
            resetToFresh();
            navigate('/welcome');
          } else {
            loadDemo();
            navigate('/today');
          }
          setConfirming(null);
          announce(confirming === 'fresh' ? 'Personal data cleared.' : 'Demo household loaded.', { tone: 'good' });
        }}
      />
    </Page>
  );
}

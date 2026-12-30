import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { Button, Card, ConfirmDialog, Field, Icon, Input, Page, PageHeader, SectionHeading, Select, SimulatedTag, Status, useAnnouncer, Grid, GridItem } from '@px/design-system';
import { NEWSLETTER, SCHOOL_SOURCE, WASTE_FILE, WASTE_SOURCE } from '../config/fixtures';
import { personalIntelligence } from '../config/intelligence';
import { canSeeHub, records, usePersonal } from '../data/store';
import type { Recurrence } from '../data/types';
import { fromLocalInput } from '../hub/recordUi';
import { useMe, usePersonalShell } from '../shell/PersonalShell';
import { decisions } from '../ui/Page';

function useSource(label: string) {
  const a = personalIntelligence;
  return useSyncExternalStore(a.subscribe, () => a.isSourceAvailable(label), () => true);
}

/** Schedule import (section 9 scenarios 1–2): Sixth reads, you review each date, or add them by hand. */
export function ImportPage() {
  const me = useMe();
  const { askSixth } = usePersonalShell();
  const { announce } = useAnnouncer();
  const hubs = usePersonal((s) => s.hubs.filter((h) => canSeeHub(me.id, h)));
  const people = usePersonal((s) => s.members.filter((m) => m.status === 'active'));
  const imported = usePersonal((s) => s.records.filter((r) => r.source === 'import_simulated'));
  const outage = useSyncExternalStore(personalIntelligence.subscribe, personalIntelligence.isOutage, personalIntelligence.isOutage);
  const wasteUp = useSource(WASTE_SOURCE);
  const schoolUp = useSource(SCHOOL_SOURCE);
  const [m, setM] = useState({ title: '', date: '', hubId: '', assigneeId: '', recurrence: 'none' as Recurrence });
  const [err, setErr] = useState<string>();
  const [undo, setUndo] = useState<string | null>(null);

  const groups = imported.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.sourceLabel ?? 'Import']: (acc[r.sourceLabel ?? 'Import'] ?? 0) + 1 }), {});
  const hubId = m.hubId || hubs.find((h) => h.context === 'household')?.id || hubs[0]?.id || '';
  const hub = hubs.find((h) => h.id === hubId);

  const addManual = (e: FormEvent) => {
    e.preventDefault();
    if (!m.title.trim()) return setErr('Add a title.');
    const date = fromLocalInput(m.date);
    if (!date) return setErr('Pick a date and time.');
    if (!hub) return setErr('Create a Hub first (Library).');
    setErr(undefined);
    records.create({
      hubId,
      type: 'event',
      title: m.title.trim(),
      date,
      recurrence: m.recurrence,
      assigneeId: m.assigneeId || undefined,
      ownerId: me.id,
      sharedWith: hub.context === 'household' ? hub.memberIds.filter((x) => x !== me.id) : [],
      pendingApproval: hub.context === 'household' && me.role === 'child' ? true : undefined,
      source: 'manual',
      done: false,
      stage: 'todo',
    });
    announce(`Added ${m.title} to ${hub.name}.`, { tone: 'good' });
    setM({ ...m, title: '', date: '' });
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Import"
        title="Bring in schedules"
        description="Sixth reads a schedule or newsletter and shows every date it found. You keep, change or drop each one, and choose who’s responsible, before anything is added."
        meta={decisions(['P03-D04', 'P03-D05', 'P06-D03'])}
      />
      {outage && (
        <p role="note" className="rounded-input border border-warn/40 bg-surface px-3 py-2 text-caption text-ink">
          Sixth is offline (simulated). Use “Add by hand” below — it works the same and costs nothing.
        </p>
      )}

      <Grid>
        <GridItem span={{ md: 8, lg: 4 }}>
          <Card className="h-full" label="Trash schedule">
            <div className="flex items-center justify-between">
              <h2 className="text-body font-semibold text-ink">Trash pickup</h2>
              <SimulatedTag />
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-input bg-elevated px-3 py-2">
              <Icon name="inbox" size={16} className="mt-1 text-muted" />
              <div>
                <div className="text-caption font-medium text-ink">{WASTE_FILE.name}</div>
                <div className="text-xs text-muted">{WASTE_FILE.summary}</div>
              </div>
            </div>
            <p className="mt-2 text-xs">{wasteUp ? <Status tone="good">Source reachable</Status> : <Status tone="bad">Source unavailable (simulated)</Status>}</p>
            <Button className="mt-3" icon="sparkle" onClick={() => askSixth('Import the trash pickup schedule')}>
              Import with Sixth
            </Button>
          </Card>
        </GridItem>

        <GridItem span={{ md: 8, lg: 8 }}>
          <Card label="School newsletter" className="h-full">
            <div className="flex items-center justify-between">
              <h2 className="text-body font-semibold text-ink">School newsletter</h2>
              <SimulatedTag>Synthetic email</SimulatedTag>
            </div>
            <article aria-label="Newsletter" className="mt-3 rounded-input border border-line bg-bg px-3 py-3">
              <div className="text-xs text-muted">From {NEWSLETTER.from}</div>
              <div className="text-caption font-medium text-ink">{NEWSLETTER.subject}</div>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-caption leading-relaxed text-ink-strong">{NEWSLETTER.body}</pre>
            </article>
            <p className="mt-2 text-xs">{schoolUp ? <Status tone="good">Source reachable</Status> : <Status tone="bad">Source unavailable (simulated)</Status>}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="primary" icon="sparkle" onClick={() => askSixth('Read the school newsletter and add the dates')}>
                Read with Sixth
              </Button>
              <Button onClick={() => askSixth('Import dates from the scanned school newsletter')}>Try the damaged scan</Button>
            </div>
            <p className="mt-2 text-xs text-muted">The damaged scan shows what happens when Sixth can’t finish: nothing is added, and you can retry or add dates by hand.</p>
          </Card>
        </GridItem>
      </Grid>

      <section aria-labelledby="manual-h">
        <SectionHeading id="manual-h" title="Add by hand" eyebrow="Always available, never billed" />
        <form onSubmit={addManual} noValidate className="mt-3 grid gap-3 rounded-card border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="What" error={err}>
            {(p) => <Input {...p} value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} placeholder="Picture day" />}
          </Field>
          <Field label="When">{(p) => <Input {...p} type="datetime-local" value={m.date} onChange={(e) => setM({ ...m, date: e.target.value })} />}</Field>
          <Field label="Hub">
            {(p) => (
              <Select {...p} value={hubId} onChange={(e) => setM({ ...m, hubId: e.target.value })}>
                {hubs.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Responsible">
            {(p) => (
              <Select {...p} value={m.assigneeId} onChange={(e) => setM({ ...m, assigneeId: e.target.value })}>
                <option value="">Everyone</option>
                {people.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name.split(' ')[0]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Repeats">
            {(p) => (
              <Select {...p} value={m.recurrence} onChange={(e) => setM({ ...m, recurrence: e.target.value as Recurrence })}>
                <option value="none">No</option>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Every 2 weeks</option>
                <option value="monthly">Monthly</option>
              </Select>
            )}
          </Field>
          <div className="sm:col-span-2 lg:col-span-5">
            <Button type="submit" icon="plus">
              Add date
            </Button>
          </div>
        </form>
      </section>

      <section aria-labelledby="hist-h">
        <SectionHeading id="hist-h" title="Imported" />
        {Object.keys(groups).length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nothing imported yet.</p>
        ) : (
          <ul role="list" className="mt-3 flex flex-col gap-2">
            {Object.entries(groups).map(([src, n]) => (
              <li key={src} className="flex items-center gap-3 rounded-input border border-line bg-surface px-3 py-3">
                <span className="flex-1 text-sm text-ink">
                  {src} <span className="text-xs text-muted">· {n} dates</span>
                </span>
                <Button size="sm" variant="quiet" onClick={() => setUndo(src)}>
                  Undo import
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={!!undo}
        title="Undo this import?"
        description={`Removes the ${undo ? groups[undo] : 0} dates added from ${undo ?? ''} for everyone in the household.`}
        confirmLabel="Remove dates"
        tone="danger"
        onCancel={() => setUndo(null)}
        onConfirm={() => {
          imported.filter((r) => r.sourceLabel === undo).forEach((r) => records.remove(r.id));
          announce(`Removed dates from ${undo}.`);
          setUndo(null);
        }}
      />
    </Page>
  );
}

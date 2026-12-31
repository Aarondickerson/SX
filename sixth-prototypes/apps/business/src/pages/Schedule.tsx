import { useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { AgendaList, Button, dayKey, Drawer, MonthGrid, Page, PageHeader, Segmented, SimulatedTag, Status, WriteStatus } from '@px/design-system';
import { useBusiness } from '../data/store';
import { PMS_SOURCE, businessIntelligence } from '../config/intelligence';
import { cancelVisit, confirmVisit } from '../domain/actions';
import { useActor, useCan } from '../hooks/access';
import { OPS, useLoad, useWrite } from '../hooks/io';
import { LoadGate, fmtDateTime } from '../components/Page';
import { VisitForm } from '../components/VisitForm';

const LABEL = { requested: 'Requested, not booked', confirmed: 'Confirmed', unconfirmed: 'Unconfirmed', cancelled: 'Cancelled' } as const;
const TONE = { requested: 'warn', confirmed: 'good', unconfirmed: 'warn', cancelled: 'neutral' } as const;

export function usePmsOnline() {
  return useSyncExternalStore(
    (cb) => businessIntelligence.subscribe(cb),
    () => businessIntelligence.isSourceAvailable(PMS_SOURCE),
  );
}

export function SchedulePage() {
  const actor = useActor();
  const s = useBusiness((x) => x);
  const { phase, retry } = useLoad('schedule');
  const write = useWrite();
  const canRequest = useCan('business.appointment.request').allowed;
  const canConfirm = useCan('business.appointment.confirm').allowed;
  const canMeet = useCan('business.meeting.create').allowed;
  const online = usePmsOnline();
  const [view, setView] = useState<'agenda' | 'month'>('agenda');
  const [month, setMonth] = useState(() => new Date());
  const [selected, setSelected] = useState(() => dayKey(new Date()));
  const [form, setForm] = useState<'visit' | 'internal' | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showCancelled, setShowCancelled] = useState(false);

  const nameOf = (id?: string) => s.customers.find((c) => c.id === id)?.name;
  const live = s.appointments.filter((a) => showCancelled || a.status !== 'cancelled');
  const entries = live.map((a) => ({
    id: a.id,
    title: a.kind === 'internal' ? a.title : `${nameOf(a.customerId) ?? 'Unknown'} · ${a.title}`,
    start: a.start,
    end: a.end,
    meta: a.kind === 'internal' ? 'Internal meeting' : LABEL[a.status],
    tone: a.kind === 'internal' ? ('neutral' as const) : TONE[a.status],
    simulated: a.kind === 'visit',
  }));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = entries.filter((e) => new Date(e.start) >= today);
  const dayEntries = entries.filter((e) => dayKey(new Date(e.start)) === selected);
  const open = s.appointments.find((a) => a.id === openId);

  return (
    <Page>
      <PageHeader
        title="Schedule"
        description="Visits come from the practice system; internal meetings stay here."
        actions={
          <>
            {canMeet && <Button onClick={() => setForm('internal')}>Add meeting</Button>}
            {canRequest && (
              <Button variant="primary" icon="calendar" onClick={() => setForm('visit')}>
                Request appointment
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-body text-ink-strong">
          <SimulatedTag>Practice system</SimulatedTag>
          {online ? 'Synced 4 min ago (simulated)' : <span className="text-bad-text">Offline. Showing the last sync; new requests will fail.</span>}
        </p>
        <div className="flex items-center gap-3">
          <label className="inline-flex min-h-control-sm items-center gap-2 text-body text-ink-strong">
            <input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent-solid))]" />
            Show cancelled
          </label>
          <Segmented
            label="Schedule view"
            value={view}
            onChange={setView}
            options={[
              { value: 'agenda', label: 'Agenda', icon: 'agenda' },
              { value: 'month', label: 'Month', icon: 'calendar' },
            ]}
          />
        </div>
      </div>
      <LoadGate phase={phase} retry={retry} label="the schedule" rows={6}>
        {view === 'agenda' ? (
          <AgendaList label="Upcoming schedule" entries={upcoming} onOpen={setOpenId} emptyText="Nothing upcoming." />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
            <MonthGrid month={month} entries={entries} selected={selected} onSelect={setSelected} onMonthChange={setMonth} />
            <AgendaList label="Selected day" entries={dayEntries} onOpen={setOpenId} emptyText="Nothing on this day." />
          </div>
        )}
        <WriteStatus phase={write.phase} onRetry={write.retry} />
      </LoadGate>

      <VisitForm open={form !== null} mode={form ?? 'visit'} onClose={() => setForm(null)} />
      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open?.title ?? ''}>
        {open && (
          <div className="flex flex-col gap-4 text-body">
            <Status tone={open.kind === 'internal' ? 'neutral' : TONE[open.status]}>{open.kind === 'internal' ? 'Internal meeting' : LABEL[open.status]}</Status>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
              <dt className="text-muted">When</dt>
              <dd className="font-mono tabular">{fmtDateTime.format(new Date(open.start))}</dd>
              {open.customerId && (
                <>
                  <dt className="text-muted">Who</dt>
                  <dd>
                    <Link to={`/customers/${open.customerId}?tab=visits`} className="font-medium text-accent underline-offset-2 hover:underline">
                      {nameOf(open.customerId)}
                    </Link>
                  </dd>
                </>
              )}
              <dt className="text-muted">Source</dt>
              <dd>{open.kind === 'internal' ? 'This workspace' : 'Practice system (simulated)'}</dd>
            </dl>
            {open.kind === 'visit' && open.status === 'requested' && (
              <p className="text-muted">The practice system hasn't confirmed this yet. Front office can't confirm it; an office manager records the confirmation once the practice system books it.</p>
            )}
            <div className="flex flex-wrap gap-2">
              {open.kind === 'visit' && open.status === 'requested' && canConfirm && (
                <Button variant="primary" onClick={() => void write.run(() => confirmVisit(open.id, actor.name), { op: OPS.pms, success: 'Confirmation recorded (simulated practice system).' })}>
                  Record confirmation
                </Button>
              )}
              {open.status !== 'cancelled' && (open.kind === 'internal' ? canMeet : canRequest) && (
                <Button variant="danger" onClick={() => void write.run(() => cancelVisit(open.id, actor.name), { op: open.kind === 'visit' ? OPS.pms : OPS.save, success: `Cancelled ${open.title}.` })}>
                  Cancel {open.kind === 'internal' ? 'meeting' : 'visit'}
                </Button>
              )}
            </div>
            <WriteStatus phase={write.phase} onRetry={write.retry} />
          </div>
        )}
      </Drawer>
    </Page>
  );
}

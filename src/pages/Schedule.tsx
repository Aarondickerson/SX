import { useNavigate } from 'react-router-dom';
import { Page, PageHeader } from '@/components/PageHeader';
import { Badge, Card } from '@/components/ui/primitives';
import { StaleBanner, SyncChip } from '@/components/ui/states';
import { Icon } from '@/components/icons';
import { useDb } from '@/lib/useStore';
import { useSession } from '@/lib/session';
import { contactById, latestSync } from '@/lib/selectors';
import { fullName, relTime, timeLabel } from '@/lib/format';
import type { AppointmentStatus } from '@/lib/types';

const tone: Record<AppointmentStatus, 'green' | 'amber' | 'neutral' | 'red'> = {
  confirmed: 'green',
  pending: 'amber',
  completed: 'neutral',
  canceled: 'red',
  no_show: 'red',
};

export default function Schedule() {
  const db = useDb();
  const { locationId } = useSession();
  const nav = useNavigate();
  const appts = db.appointments
    .filter((a) => locationId === 'all' || locationId == null || a.locationId === locationId)
    .sort((a, b) => +new Date(a.startAt) - +new Date(b.startAt));
  const sync = latestSync(db, locationId);

  return (
    <Page className="max-w-[920px]">
      <PageHeader
        title="Schedule"
        subtitle="Read-only mirror of Eaglesoft. A pending request is never shown as a confirmed appointment."
        actions={sync && <SyncChip label={`Eaglesoft · ${relTime(sync)}`} />}
      />

      <div className="mb-5">
        <StaleBanner
          message="Booking writes are paused in this demo — we won’t show times we can’t verify in Eaglesoft."
          asOf={sync ? relTime(sync) : undefined}
        />
      </div>

      <Card className="divide-y divide-line overflow-hidden">
        {appts.map((a) => {
          const c = contactById(db, a.contactId);
          return (
            <button
              key={a.id}
              onClick={() => c && nav(`/patients/${c.id}`)}
              className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-elev/40"
            >
              <div className="w-16 shrink-0 text-center">
                <div className="font-display text-lg font-bold text-ink-pri">{timeLabel(a.startAt).split(' ')[0]}</div>
                <div className="font-mono text-[10px] text-ink-ter">{new Date(a.startAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
              </div>
              <div className="h-10 w-px bg-line" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-ink-pri">{a.title}</div>
                <div className="truncate text-xs text-ink-sec">{c ? fullName(c) : 'Unknown'} · {a.provider}</div>
              </div>
              {a.source === 'request' ? (
                <Badge tone="amber"><Icon.clock size={12} /> Request</Badge>
              ) : (
                <Badge tone={tone[a.status]} dot>{a.status}</Badge>
              )}
            </button>
          );
        })}
        {appts.length === 0 && <div className="px-5 py-12 text-center text-sm text-ink-sec">No appointments synced for this location.</div>}
      </Card>
    </Page>
  );
}

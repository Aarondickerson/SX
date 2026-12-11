import { useState } from 'react';
import { Icon } from '@/components/icons';
import { Avatar, Badge, Button, StatusDot } from '@/components/ui/primitives';
import { Textarea } from '@/components/ui/primitives';
import { SyncChip } from '@/components/ui/states';
import { AIBriefing } from '@/components/AIBriefing';
import { ConsentBadge, TypeBadge, sourceLabel } from '@/components/contact-bits';
import { useDb } from '@/lib/useStore';
import { useSession } from '@/lib/session';
import {
  activityForContact,
  appointmentsForContact,
  notesForContact,
  tasksForContact,
} from '@/lib/selectors';
import { addNote, toggleTask } from '@/lib/actions';
import { dateLabel, fullName, initials, isOverdue, relTime } from '@/lib/format';
import type { AppointmentStatus, ID } from '@/lib/types';
import { cn } from '@/lib/cn';

const apptTone: Record<AppointmentStatus, 'green' | 'amber' | 'neutral' | 'red'> = {
  confirmed: 'green',
  completed: 'neutral',
  pending: 'amber',
  canceled: 'red',
  no_show: 'red',
};

type Tab = 'overview' | 'tasks' | 'activity';

export function RecordPanel({ contactId, compact = false }: { contactId: ID; compact?: boolean }) {
  const db = useDb();
  const { user } = useSession();
  const [tab, setTab] = useState<Tab>('overview');
  const [noteText, setNoteText] = useState('');

  const contact = db.contacts.find((c) => c.id === contactId);
  if (!contact) return <div className="p-6 text-sm text-ink-sec">Record not found.</div>;

  const tasks = tasksForContact(db, contactId);
  const notes = notesForContact(db, contactId);
  const activity = activityForContact(db, contactId);
  const appts = appointmentsForContact(db, contactId);
  const overdueNote = contact.statusNote?.toLowerCase().includes('overdue');

  const facts = [
    { icon: <Icon.phone size={16} />, label: 'Phone', value: contact.phone },
    { icon: <Icon.mail size={16} />, label: 'Email', value: contact.email },
    contact.dob && { icon: <Icon.cake size={16} />, label: 'Date of birth', value: new Date(contact.dob).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) },
    contact.insurance && { icon: <Icon.shield size={16} />, label: 'Insurance', value: contact.insurance },
  ].filter(Boolean) as { icon: JSX.Element; label: string; value: string }[];

  return (
    <div className={cn('flex flex-col', compact ? 'gap-4 p-5' : 'gap-5')}>
      {/* profile */}
      <div className="flex items-start gap-4">
        <Avatar initials={initials(contact)} size={compact ? 52 : 60} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-bold text-ink-pri">{fullName(contact)}</h2>
            <TypeBadge type={contact.type} />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
            {contact.statusNote && (
              <span className="flex items-center gap-1.5 text-ink-pri">
                <StatusDot tone={overdueNote ? 'red' : 'amber'} />
                {contact.statusNote}
              </span>
            )}
            <ConsentBadge consent={contact.consent} />
          </div>
          {contact.eaglesoftId && (
            <div className="mt-2">
              <SyncChip label={`Eaglesoft ${contact.eaglesoftId} · ${relTime(contact.syncedAt)}`} />
            </div>
          )}
        </div>
      </div>

      {/* actions */}
      <div className="grid grid-cols-3 gap-2.5">
        <Button variant="primary" leading={<Icon.phone size={17} />}>Call</Button>
        <Button variant="secondary" leading={<Icon.mail size={17} />}>Message</Button>
        <Button variant="secondary" leading={<Icon.calendar size={17} />}>Schedule</Button>
      </div>

      {/* AI */}
      <AIBriefing action={{ label: 'Call to reschedule recall' }}>
        {contact.type === 'patient'
          ? `Last activity ${relTime(contact.lastActivityAt)}. ${overdueNote ? 'Overdue on recall — ' : ''}insurance renews in January, a good moment to rebook before benefits lapse.`
          : `New ${sourceLabel(contact.source, contact.sourceProvenance)} inquiry about “${contact.serviceInterest ?? 'a visit'}”. Respond within the hour for the best conversion.`}
      </AIBriefing>

      {/* tabs */}
      <div className="flex gap-1 border-b border-line">
        {(['overview', 'tasks', 'activity'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'relative px-3 py-2.5 text-sm font-medium capitalize transition-colors',
              tab === t ? 'text-ink-pri' : 'text-ink-sec hover:text-ink-pri',
            )}
          >
            {t === 'tasks' ? `Tasks (${tasks.filter((x) => x.status === 'open').length})` : t}
            {tab === t && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-plum-bright" />}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="flex flex-col gap-4">
          <div className="card divide-y divide-soft px-4">
            {facts.map((f) => (
              <div key={f.label} className="flex items-center gap-3 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-elev text-ink-sec">{f.icon}</span>
                <div>
                  <div className="eyebrow">{f.label}</div>
                  <div className="text-sm font-medium text-ink-pri">{f.value}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="card p-4">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="font-display font-bold text-ink-pri">Appointments</h3>
              <span className="font-mono text-[9px] uppercase tracking-wider text-ink-ter">Eaglesoft · source of truth</span>
            </div>
            <div className="divide-y divide-soft">
              {appts.map((a) => (
                <div key={a.id} className="flex items-center gap-3 py-3">
                  <span className="font-mono text-xs text-ink-sec">{dateLabel(a.startAt)}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink-pri">{a.title}</span>
                  <Badge tone={apptTone[a.status]}>
                    {a.status === 'pending' ? 'Pending' : a.status === 'completed' ? 'Done' : a.status}
                  </Badge>
                </div>
              ))}
              {appts.length === 0 && <p className="py-3 text-sm text-ink-sec">No appointments on file.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="flex flex-col gap-2">
          {tasks.map((t) => (
            <div key={t.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
              <button
                onClick={() => toggleTask(t, user?.id)}
                className={cn(
                  'flex h-5 w-5 items-center justify-center rounded-md border transition-colors',
                  t.status === 'done'
                    ? 'border-good bg-good/20 text-good'
                    : 'border-line text-transparent hover:border-plum-bright',
                )}
              >
                <Icon.check size={14} />
              </button>
              <div className="min-w-0 flex-1">
                <div className={cn('text-sm font-medium', t.status === 'done' ? 'text-ink-ter line-through' : 'text-ink-pri')}>
                  {t.title}
                </div>
                <div className="text-xs text-ink-sec">
                  {t.status === 'done' ? `Completed ${relTime(t.completedAt)}` : `Due ${relTime(t.dueAt)}`}
                </div>
              </div>
              {t.status === 'open' && isOverdue(t.dueAt) && <Badge tone="red">Overdue</Badge>}
            </div>
          ))}
          {tasks.length === 0 && <p className="py-3 text-sm text-ink-sec">No tasks yet.</p>}
        </div>
      )}

      {tab === 'activity' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add a note…"
              className="min-h-[72px]"
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                disabled={!noteText.trim()}
                onClick={() => {
                  if (user) addNote(contact.id, user.id, noteText.trim());
                  setNoteText('');
                }}
              >
                Add note
              </Button>
            </div>
          </div>

          <ol className="relative ml-1.5 border-l border-line pl-5">
            {[...notes.map((n) => ({
              id: n.id,
              when: n.createdAt,
              title: 'Note',
              detail: n.body,
              tone: 'plum' as const,
            })),
            ...activity.map((a) => ({
              id: a.id,
              when: a.createdAt,
              title: a.summary,
              detail: a.detail,
              tone: (a.kind === 'sync' ? 'green' : 'neutral') as 'green' | 'neutral',
            }))]
              .sort((x, y) => +new Date(y.when) - +new Date(x.when))
              .map((ev) => (
                <li key={ev.id} className="relative pb-4">
                  <span className="absolute -left-[26px] top-1 flex h-3 w-3 items-center justify-center">
                    <StatusDot tone={ev.tone} size={9} />
                  </span>
                  <div className="text-sm font-medium text-ink-pri">{ev.title}</div>
                  {ev.detail && <div className="text-sm text-ink-sec">{ev.detail}</div>}
                  <div className="mt-0.5 font-mono text-[10px] text-ink-ter">{relTime(ev.when)}</div>
                </li>
              ))}
          </ol>
        </div>
      )}
    </div>
  );
}

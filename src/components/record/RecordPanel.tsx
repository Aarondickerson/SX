import { useCallback, useId, useRef, useState, type ReactNode } from 'react';
import { Icon, Sparkle } from '@/components/icons';
import { Badge, Button, Input, StatusDot } from '@/components/ui/primitives';
import { Textarea } from '@/components/ui/primitives';
import { EmptyState, ErrorState, PermissionDenied } from '@/components/ui/states';
import { WriteStatus } from '@/components/ui/WriteStatus';
import { SixthInsight } from '@/components/sixth/SixthInsight';
import { SixthAnswer } from '@/components/sixth/SixthAnswer';
import { DraftWithSixth } from '@/components/sixth/DraftWithSixth';
import { SixthDocked } from '@/components/sixth/SixthDocked';
import { sourceLabel } from '@/components/contact-bits';
import { RecordHeader, RecordSkeleton } from './RecordHeader';
import { RecordTabPanel, RecordTabs } from './RecordTabs';
import { useDb } from '@/lib/useStore';
import { useSession } from '@/lib/session';
import {
  activityForContact,
  appointmentsForContact,
  notesForContact,
  tasksForContact,
} from '@/lib/selectors';
import { useAddNote, useContactsData, useCreateTask, useSetTaskStatus } from '@/lib/data';
import { PermissionError } from '@/lib/backend';
import { describeAsync } from '@/lib/writeState';
import { ROLES } from '@/lib/config';
import { dateLabel, fullName, isOverdue, relTime } from '@/lib/format';
import type { AppointmentStatus, ID } from '@/lib/types';
import { cn } from '@/lib/cn';

const apptTone: Record<AppointmentStatus, 'green' | 'amber' | 'neutral' | 'red'> = {
  confirmed: 'green',
  completed: 'neutral',
  pending: 'amber',
  canceled: 'red',
  no_show: 'red',
};

type Tab = 'overview' | 'visits' | 'followups' | 'activity';

export function RecordPanel({
  contactId,
  compact = false,
  association,
}: {
  contactId: ID;
  compact?: boolean;
  /** Rendered in the record header between the tags and the contact grid. */
  association?: ReactNode;
}) {
  const db = useDb();
  const { user } = useSession();
  const contactsQ = useContactsData('all');
  const tabIdPrefix = useId();
  const [tab, setTab] = useState<Tab>('overview');
  const [noteText, setNoteText] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const [noteDraftOpen, setNoteDraftOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSaved, setTaskSaved] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const draftIdx = useRef(0);

  const { setStatus } = useSetTaskStatus();
  const { add: addNote, isPending: noteSaving, error: noteError } = useAddNote();
  const { create: createTask, isPending: taskSaving, error: taskError } = useCreateTask();

  const contact = contactsQ.contacts.find((c) => c.id === contactId);

  // "Draft with Sixth" seed drafts (synthetic in the local demo; a backend would
  // ground these). Memoized on the contact's stable fields so the composer does
  // not re-draft over the user's edits on unrelated re-renders.
  const cName = contact ? fullName(contact) : '';
  const cType = contact?.type;
  const cInterest = contact?.serviceInterest;
  const genNoteDraft = useCallback(() => {
    const drafts =
      cType === 'patient'
        ? [
            `Called ${cName} about the upcoming recall and January insurance renewal; left a voicemail and will try again tomorrow.`,
            `Reached out to ${cName} to rebook before benefits lapse; awaiting a callback.`,
          ]
        : [
            `Followed up on ${cName}'s ${cInterest ?? 'inquiry'}; shared next steps and offered two appointment windows.`,
            `Contacted ${cName} about their inquiry; left a message with scheduling options.`,
          ];
    const text = drafts[draftIdx.current % drafts.length];
    draftIdx.current += 1;
    return text;
  }, [cName, cType, cInterest]);

  if (contactsQ.isPermissionDenied) {
    return <PermissionDenied role={user ? ROLES[user.role]?.label : undefined} />;
  }
  if (contactsQ.isLoading) return <RecordSkeleton compact={compact} />;
  if (contactsQ.isError) {
    return (
      <ErrorState
        title="Couldn’t load this record"
        body="Nothing changed. Check your connection and try again."
        errorRef={contactsQ.error?.name}
        onRetry={contactsQ.refetch}
      />
    );
  }
  if (!contact) {
    return (
      <EmptyState
        icon={<Icon.patients size={26} />}
        title="Record not found"
        body="This record may have been archived or isn’t in your authorized location."
      />
    );
  }

  // Operation E — note create. Strict pending; the composer text is preserved
  // until a confirmed success (spec §4E), so a failed/rolled-back write keeps
  // what the user typed.
  async function submitNote() {
    const body = noteText.trim();
    if (!body || !contact) return;
    setNoteSaved(false);
    try {
      await addNote(contact.id, body);
      setNoteText('');
      setNoteSaved(true);
    } catch {
      /* keep the text for retry — nothing was saved */
    }
  }
  const noteState = describeAsync({
    isPending: noteSaving,
    error: noteError,
    succeeded: noteSaved,
    isPermission: noteError instanceof PermissionError,
    messages: {
      submitting: 'Adding…',
      success: 'Note added',
      error: 'Couldn’t add the note — your text is kept. Retry.',
    },
  });

  // Operation C — task create. Strict pending; the title is preserved on error.
  async function submitTask() {
    const title = taskTitle.trim();
    if (!title || !contact) return;
    setTaskSaved(false);
    try {
      await createTask({
        contactId: contact.id,
        locationId: contact.locationId,
        title,
        kind: 'followup',
        dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        assigneeId: user?.id,
      });
      setTaskTitle('');
      setTaskSaved(true);
    } catch {
      /* keep the title for retry — nothing was saved */
    }
  }
  const taskState = describeAsync({
    isPending: taskSaving,
    error: taskError,
    succeeded: taskSaved,
    isPermission: taskError instanceof PermissionError,
    messages: {
      submitting: 'Adding…',
      success: 'Task created',
      error: 'Couldn’t create the task — nothing was saved. Retry.',
    },
  });

  const tasks = tasksForContact(db, contactId);
  const notes = notesForContact(db, contactId);
  const activity = activityForContact(db, contactId);
  const appts = appointmentsForContact(db, contactId);
  const overdueNote = contact.statusNote?.toLowerCase().includes('overdue');

  const openTasks = tasks.filter((x) => x.status === 'open').length;
  const facts = [
    contact.dob && { icon: <Icon.cake size={16} />, label: 'Date of birth', value: new Date(contact.dob).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) },
    contact.insurance && { icon: <Icon.shield size={16} />, label: 'Insurance', value: contact.insurance },
    { icon: <Icon.link size={16} />, label: 'Source', value: sourceLabel(contact.source, contact.sourceProvenance) },
    contact.serviceInterest && { icon: <Icon.info size={16} />, label: 'Interested in', value: contact.serviceInterest },
  ].filter(Boolean) as { icon: JSX.Element; label: string; value: string }[];

  return (
    <div className={cn('flex flex-col', compact ? 'gap-4 p-5' : 'gap-5')}>
      <RecordHeader contact={contact} compact={compact} association={association} />

      {/* actions */}
      <div className="grid grid-cols-3 gap-2.5">
        <Button variant="primary" leading={<Icon.phone size={17} />}>Call</Button>
        <Button variant="secondary" leading={<Icon.mail size={17} />}>Message</Button>
        <Button variant="secondary" leading={<Icon.calendar size={17} />}>Schedule</Button>
      </div>

      {/* Sixth — inline insight (§5) + a contextual docked launcher. */}
      <div className="flex flex-col gap-2">
        <SixthInsight action={{ label: 'Call to reschedule recall' }}>
          {contact.type === 'patient'
            ? `Last activity ${relTime(contact.lastActivityAt)}. ${overdueNote ? 'Overdue on recall — ' : ''}insurance renews in January, a good moment to rebook before benefits lapse.`
            : `New ${sourceLabel(contact.source, contact.sourceProvenance)} inquiry about “${contact.serviceInterest ?? 'a visit'}”. Respond within the hour for the best conversion.`}
        </SixthInsight>
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          aria-expanded={dockOpen}
          className="inline-flex items-center gap-1.5 self-start rounded text-sm font-medium text-ink-sec transition-colors hover:text-ink-pri"
        >
          <Sparkle size={14} className="text-ai-accent" aria-hidden />
          {dockOpen ? 'Hide Sixth' : 'Ask Sixth'}
        </button>
        {dockOpen && (
          <SixthDocked
            recordContext={`${fullName(contact)} · ${contact.type === 'patient' ? 'Patient' : 'Inquiry'}`}
            answer={
              <SixthAnswer>
                {`${overdueNote ? 'Overdue on recall. ' : ''}Last activity ${relTime(contact.lastActivityAt)}.`}
              </SixthAnswer>
            }
            prompts={['What’s the next best action?', 'Summarize recent activity']}
            onClose={() => setDockOpen(false)}
          />
        )}
      </div>

      <RecordTabs
        idPrefix={tabIdPrefix}
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'visits', label: 'Visits' },
          { id: 'followups', label: openTasks ? `Follow-ups (${openTasks})` : 'Follow-ups' },
          { id: 'activity', label: 'Activity' },
        ]}
      />

      <RecordTabPanel idPrefix={tabIdPrefix} id={tab}>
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
          </div>
        )}

        {tab === 'visits' && (
          <div className="flex flex-col gap-4">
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

        {tab === 'followups' && (
          <div className="flex flex-col gap-2">
            {/* Operation C — add task (inline composer on the record follow-ups tab,
                per spec §4C). Final hi-fi layout is owned by the design track. */}
            <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
              <div className="flex items-center gap-2">
                <Input
                  value={taskTitle}
                  onChange={(e) => {
                    setTaskTitle(e.target.value);
                    setTaskSaved(false);
                  }}
                  placeholder="Add a task…"
                  aria-label="New task title"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void submitTask();
                  }}
                />
                <Button
                  size="sm"
                  disabled={!taskTitle.trim()}
                  loading={taskSaving}
                  loadingLabel="Adding…"
                  onClick={() => void submitTask()}
                >
                  Add task
                </Button>
              </div>
              <WriteStatus state={taskState} />
            </div>
            {tasks.map((t) => (
              <div key={t.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
                <button
                  onClick={() => void setStatus(t, t.status !== 'done')}
                  aria-label={t.status === 'done' ? 'Mark task open' : 'Mark task done'}
                  className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-md border transition-colors',
                    t.status === 'done'
                      ? 'border-good bg-good/20 text-good'
                      : 'border-line text-transparent hover:border-accent',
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
                onChange={(e) => {
                  setNoteText(e.target.value);
                  setNoteSaved(false);
                }}
                placeholder="Add a note…"
                aria-label="Add a note"
                className="min-h-[72px]"
              />
              {noteDraftOpen && (
                <DraftWithSixth
                  generate={genNoteDraft}
                  context={`note for ${fullName(contact)}`}
                  onInsert={(text) => {
                    // Insert only hands the draft to the field — it never sends or
                    // saves. The explicit "Add note" below performs the write through
                    // the adopted server-write standard (useAddNote: strict-pending,
                    // idempotent, honest rollback).
                    setNoteText(text);
                    setNoteSaved(false);
                    setNoteDraftOpen(false);
                  }}
                  onDiscard={() => setNoteDraftOpen(false)}
                />
              )}
              <div className="flex items-center justify-between gap-3">
                <WriteStatus state={noteState} />
                <div className="flex items-center gap-2">
                  {!noteDraftOpen && (
                    <Button
                      size="sm"
                      variant="secondary"
                      leading={<Sparkle size={14} className="text-ai-accent" aria-hidden />}
                      onClick={() => setNoteDraftOpen(true)}
                    >
                      Draft with Sixth
                    </Button>
                  )}
                  <Button
                    size="sm"
                    disabled={!noteText.trim()}
                    loading={noteSaving}
                    loadingLabel="Adding…"
                    onClick={() => void submitNote()}
                  >
                    Add note
                  </Button>
                </div>
              </div>
            </div>

            <ol className="relative ml-1.5 border-l border-line pl-5">
              {[...notes.map((n) => ({
                id: n.id,
                when: n.createdAt,
                title: 'Note',
                detail: n.body,
                tone: 'accent' as const,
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
      </RecordTabPanel>
    </div>
  );
}

import { useEffect, useState, type ChangeEvent } from 'react';
import { Button, Checkbox, ConfirmDialog, Drawer, Field, IconButton, Input, Select, SimulatedTag, Textarea, Toggle, useAnnouncer } from '@px/design-system';
import { recordTypesFor } from '../config/library';
import { STORAGE_FULL_MESSAGE, editRecordAs, isAdult, lastWriteSaved, needsApproval, records, usePersonal } from '../data/store';
import type { Attachment, Hub, LifeRecord, Member, RecordType, Recurrence } from '../data/types';
import { TYPE_LABEL, describeChanges, fromLocalInput, toLocalInput } from './recordUi';

type Draft = Omit<LifeRecord, 'id'> & { id?: string };

const PREVIEW_LIMIT = 150_000;
/** Inline previews live in local storage, so one record keeps at most this much of them. */
const PREVIEW_BUDGET = 450_000;
const MAX_FILES = 20;
const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** Only the fields that differ from the saved record. */
function changed(before: Draft, after: Draft): Partial<LifeRecord> {
  const out: Record<string, unknown> = {};
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const k of keys) {
    if (k === 'id' || k === 'pendingEdit') continue;
    const a = (before as Record<string, unknown>)[k];
    const b = (after as Record<string, unknown>)[k];
    if (JSON.stringify(a) !== JSON.stringify(b)) out[k] = b;
  }
  return out as Partial<LifeRecord>;
}

export function blankRecord(hub: Hub, me: Member, type?: RecordType): Draft {
  const types = recordTypesFor(hub.capabilities);
  return {
    hubId: hub.id,
    type: type ?? types[0] ?? 'task',
    title: '',
    done: false,
    stage: 'todo',
    ownerId: me.id,
    sharedWith: hub.context === 'household' ? hub.memberIds.filter((m) => m !== me.id) : [],
    source: 'manual',
    pendingApproval: hub.context === 'household' && me.role === 'child' ? true : undefined,
  };
}

/** Create / edit / delete one record, including privacy and share/revoke (P02-D04, P06-D03). */
export function RecordEditor({ hub, me, record, onClose }: { hub: Hub; me: Member; record: Draft | null; onClose: () => void }) {
  const { announce } = useAnnouncer();
  const people = usePersonal((s) => s.members.filter((m) => m.status === 'active'));
  const [d, setD] = useState<Draft | null>(record);
  const [err, setErr] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [entry, setEntry] = useState('');
  const [fileNote, setFileNote] = useState<string>();
  useEffect(() => {
    setD(record);
    setErr(undefined);
  }, [record]);

  if (!d) return null;

  const isOwner = d.ownerId === me.id;
  const canEdit = isOwner || (!d.private && hub.memberIds.includes(me.id) && hub.context === 'household');
  const types = Array.from(new Set([...recordTypesFor(hub.capabilities), d.type]));
  const hubPeople = people.filter((m) => m.id !== d.ownerId && (hub.context === 'household' ? hub.memberIds.includes(m.id) : true));
  const set = (p: Partial<Draft>) => setD({ ...d, ...p });

  const save = () => {
    if (!d.title.trim()) {
      setErr('Give it a title.');
      return;
    }
    const clean = { ...d, title: d.title.trim(), sharedWith: d.private ? [] : d.sharedWith };
    if (d.id && record) {
      const diff = changed(record, clean);
      if (Object.keys(diff).length === 0) {
        onClose();
        return;
      }
      const out = editRecordAs(me, { ...(record as LifeRecord) }, diff);
      if (!lastWriteSaved()) return storageFull();
      announce(out === 'held' ? `Sent to an adult to approve: ${clean.title}. Nothing changes until they do (simulated guardian control).` : `Saved: ${clean.title}`, { tone: 'good' });
    } else {
      records.create(clean);
      if (!lastWriteSaved()) return storageFull();
      announce(clean.pendingApproval ? `Added: ${clean.title}. An adult will approve it (simulated).` : `Added: ${clean.title}`, { tone: 'good' });
    }
    onClose();
  };

  function storageFull() {
    setErr(STORAGE_FULL_MESSAGE);
    announce("Not saved: this device's storage is full.", { politeness: 'assertive', tone: 'bad' });
  }

  const holds = !!d.id && !!record && needsApproval(me, record as LifeRecord, { title: d.title });
  const showAmount = d.type === 'expense' || d.type === 'bill';
  const showFiles = hub.capabilities.includes('attachments') || (d.attachments?.length ?? 0) > 0;

  const addEntry = () => {
    if (!entry.trim()) return;
    set({ entries: [...(d.entries ?? []), { id: uid('ent'), text: entry.trim() }] });
    setEntry('');
  };

  const addFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!picked.length) return;
    const room = Math.max(0, MAX_FILES - (d.attachments?.length ?? 0));
    const files = picked.slice(0, room);
    const skipped = picked.length - files.length;
    if (!files.length) {
      setFileNote(`A record holds up to ${MAX_FILES} files. Remove one to add another.`);
      return;
    }
    let budget = PREVIEW_BUDGET - (d.attachments ?? []).reduce((n, a) => n + (a.preview?.length ?? 0), 0);
    let previewsDropped = 0;
    Promise.all(
      files.map(
        (f) =>
          new Promise<Attachment>((resolve) => {
            const base: Attachment = { id: uid('att'), name: f.name, size: f.size, type: f.type || 'file', addedAt: new Date().toISOString(), addedBy: me.id };
            if (!f.type.startsWith('image/') || f.size > PREVIEW_LIMIT) return resolve(base);
            const cost = Math.ceil(f.size * 1.37);
            if (cost > budget) {
              previewsDropped++;
              return resolve(base);
            }
            budget -= cost;
            const reader = new FileReader();
            reader.onload = () => resolve({ ...base, preview: String(reader.result) });
            reader.onerror = () => resolve(base);
            reader.readAsDataURL(f);
          }),
      ),
    ).then((list) => {
      set({ attachments: [...(d.attachments ?? []), ...list] });
      const notes = [`${list.length} file${list.length === 1 ? '' : 's'} attached. Save to keep ${list.length === 1 ? 'it' : 'them'}.`];
      if (previewsDropped) notes.push(`${previewsDropped} image${previewsDropped === 1 ? '' : 's'} kept without a preview to save space.`);
      if (skipped) notes.push(`${skipped} not added: a record holds up to ${MAX_FILES} files.`);
      setFileNote(notes.join(' '));
    });
  };
  const showRecurrence = ['event', 'reminder', 'routine', 'habit', 'bill', 'task'].includes(d.type);

  return (
    <>
      <Drawer
        open
        onClose={onClose}
        title={d.id ? (canEdit ? 'Edit' : 'Details') : `New ${TYPE_LABEL[d.type].toLowerCase()}`}
        width={440}
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            {d.id && isOwner ? (
              <Button variant="danger" size="sm" icon="trash" onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="quiet" onClick={onClose}>
                Cancel
              </Button>
              {canEdit && (
                <Button variant="primary" onClick={save}>
                  {d.id ? (holds ? 'Ask an adult to approve' : 'Save') : 'Add'}
                </Button>
              )}
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          {d.source !== 'manual' && d.sourceLabel && (
            <p className="flex items-center gap-2 text-xs text-muted">
              Source: {d.sourceLabel} <SimulatedTag />
            </p>
          )}
          {d.pendingApproval && <p className="rounded-input bg-elevated px-3 py-2 text-caption text-ink-strong">Waiting for an adult to approve (simulated guardian control).</p>}
          {record?.pendingEdit && (
            <p className="rounded-input bg-elevated px-3 py-2 text-caption text-ink-strong" data-testid="pending-edit">
              A change is waiting for an adult to approve: {describeChanges(record as LifeRecord, record.pendingEdit.changes)}. Until then everyone sees the version below.
            </p>
          )}
          {holds && <p className="text-xs text-muted">This belongs to {people.find((m) => m.id === d.ownerId)?.name ?? 'an adult'}. As a simulated child account, your changes wait for an adult to approve them.</p>}
          <Field label="Title" error={err} required>
            {(p) => <Input {...p} value={d.title} disabled={!canEdit} onChange={(e) => set({ title: e.target.value })} autoFocus={!d.id} />}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              {(p) => (
                <Select {...p} value={d.type} disabled={!canEdit} onChange={(e) => set({ type: e.target.value as RecordType })}>
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABEL[t]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Stage">
              {(p) => (
                <Select {...p} value={d.stage ?? 'todo'} disabled={!canEdit} onChange={(e) => set({ stage: e.target.value as Draft['stage'], done: e.target.value === 'done' })}>
                  <option value="todo">To do</option>
                  <option value="doing">In progress</option>
                  <option value="done">Done</option>
                </Select>
              )}
            </Field>
          </div>
          <Field label="Date and time" hint="Leave empty for no date.">
            {(p) => <Input {...p} type="datetime-local" value={toLocalInput(d.date)} disabled={!canEdit} onChange={(e) => set({ date: fromLocalInput(e.target.value) })} />}
          </Field>
          {showRecurrence && (
            <Field label="Repeats">
              {(p) => (
                <Select {...p} value={d.recurrence ?? 'none'} disabled={!canEdit} onChange={(e) => set({ recurrence: e.target.value as Recurrence })}>
                  {['none', 'daily', 'weekly', 'biweekly', 'monthly', 'yearly'].map((r) => (
                    <option key={r} value={r}>
                      {r === 'none' ? 'Does not repeat' : r[0].toUpperCase() + r.slice(1)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          {showAmount && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount ($)">
                {(p) => <Input {...p} type="number" min={0} step="0.01" value={d.amount ?? ''} disabled={!canEdit} onChange={(e) => set({ amount: e.target.value === '' ? undefined : Number(e.target.value) })} />}
              </Field>
              <Field label="Category">{(p) => <Input {...p} value={d.category ?? ''} disabled={!canEdit} onChange={(e) => set({ category: e.target.value })} />}</Field>
            </div>
          )}
          {d.type === 'bill' && (
            <Field label="Remind me before it renews">
              {(p) => (
                <Select {...p} value={String(d.remindDaysBefore ?? 0)} disabled={!canEdit} onChange={(e) => set({ remindDaysBefore: Number(e.target.value) || undefined })}>
                  <option value="0">No reminder</option>
                  {[1, 3, 7].map((n) => (
                    <option key={n} value={n}>
                      {n} day{n > 1 ? 's' : ''} before
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          {d.type === 'goal' && (
            <Field label={`Progress: ${d.progress ?? 0}%`}>
              {(p) => <input {...p} type="range" min={0} max={100} step={5} value={d.progress ?? 0} disabled={!canEdit} onChange={(e) => set({ progress: Number(e.target.value) })} className="w-full accent-[rgb(var(--accent))]" />}
            </Field>
          )}
          {hub.capabilities.includes('assignments') && (
            <Field label="Responsible">
              {(p) => (
                <Select {...p} value={d.assigneeId ?? ''} disabled={!canEdit} onChange={(e) => set({ assigneeId: e.target.value || undefined })}>
                  <option value="">No one in particular</option>
                  {people
                    .filter((m) => hub.memberIds.includes(m.id) || m.id === hub.ownerId)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                        {m.simulated ? ' (simulated child)' : ''}
                      </option>
                    ))}
                </Select>
              )}
            </Field>
          )}
          {d.type === 'collection' && (
            <fieldset className="flex flex-col gap-2 rounded-input border border-line p-3">
              <legend className="px-1 text-caption font-medium text-ink-strong">Items</legend>
              {(d.entries ?? []).length === 0 && <p className="text-xs text-muted">No items yet.</p>}
              <ul role="list" className="flex flex-col gap-1">
                {(d.entries ?? []).map((x) => (
                  <li key={x.id} className="flex items-center gap-2">
                    <span className="flex-1">
                      <Checkbox checked={!!x.done} disabled={!canEdit} label={x.text} onChange={(v) => set({ entries: (d.entries ?? []).map((y) => (y.id === x.id ? { ...y, done: v } : y)) })} />
                    </span>
                    {canEdit && <IconButton icon="close" label={`Remove ${x.text}`} onClick={() => set({ entries: (d.entries ?? []).filter((y) => y.id !== x.id) })} />}
                  </li>
                ))}
              </ul>
              {canEdit && (
                <div className="flex gap-2">
                  <Input aria-label="New item" placeholder="Add an item" value={entry} onChange={(e) => setEntry(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addEntry(); } }} className="flex-1" />
                  <Button size="sm" icon="plus" onClick={addEntry} disabled={!entry.trim()}>
                    Add
                  </Button>
                </div>
              )}
            </fieldset>
          )}
          <Field label="Notes">{(p) => <Textarea {...p} rows={3} value={d.notes ?? ''} disabled={!canEdit} onChange={(e) => set({ notes: e.target.value })} />}</Field>
          {showFiles && (
            <fieldset className="flex flex-col gap-2 rounded-input border border-line p-3">
              <legend className="flex items-center gap-2 px-1 text-caption font-medium text-ink-strong">
                Files <SimulatedTag />
              </legend>
              <p className="text-xs text-muted">Stored in this browser only (simulated storage). Nothing is uploaded; small images keep a preview, other files keep their name and size.</p>
              {(d.attachments ?? []).length > 0 && (
                <ul role="list" className="flex flex-col gap-1">
                  {(d.attachments ?? []).map((a) => (
                    <li key={a.id} className="flex items-center gap-2 text-caption">
                      {a.preview ? <img src={a.preview} alt="" className="size-8 rounded object-cover" /> : <span aria-hidden className="grid size-8 place-items-center rounded bg-elevated text-micro uppercase text-muted">{a.name.split('.').pop()?.slice(0, 4)}</span>}
                      <span className="min-w-0 flex-1 truncate text-ink">{a.name}</span>
                      <span className="text-xs text-muted">{kb(a.size)}</span>
                      {canEdit && <IconButton icon="close" label={`Remove ${a.name}`} onClick={() => set({ attachments: (d.attachments ?? []).filter((x) => x.id !== a.id) })} />}
                    </li>
                  ))}
                </ul>
              )}
              {canEdit && (
                <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-control border border-line px-3 py-2 text-caption font-medium text-ink hover:border-line-strong focus-within:outline focus-within:outline-2 focus-within:outline-accent">
                  Attach files
                  <input type="file" multiple className="sr-only" onChange={addFiles} aria-label="Attach files" />
                </label>
              )}
              {fileNote && <p role="status" className="text-xs text-good-text">{fileNote}</p>}
            </fieldset>
          )}

          {isOwner && (
            <fieldset className="flex flex-col gap-2 rounded-input border border-line p-3">
              <legend className="px-1 text-caption font-medium text-ink-strong">Privacy and sharing</legend>
              <Toggle checked={!!d.private} onChange={(v) => set({ private: v })} label="Private" description="Only you can see it, even in a shared Hub." />
              {!d.private && hubPeople.length > 0 && (
                <div role="group" aria-label="Shared with">
                  <div className="text-xs text-muted">Shared with</div>
                  {hubPeople.map((m) => (
                    <Checkbox
                      key={m.id}
                      checked={d.sharedWith.includes(m.id)}
                      onChange={(v) => set({ sharedWith: v ? [...d.sharedWith, m.id] : d.sharedWith.filter((x) => x !== m.id) })}
                      label={`${m.name}${m.simulated ? ' (simulated child)' : ''}`}
                    />
                  ))}
                  {d.sharedWith.length === 0 && <p className="text-xs text-muted">Not shared with anyone — only you can see it.</p>}
                </div>
              )}
              {!d.private && hubPeople.length === 0 && <p className="text-xs text-muted">No one else is in this Hub. Invite people from People & sharing.</p>}
            </fieldset>
          )}
          {!isOwner && <p className="text-xs text-muted">Shared with you by {people.find((m) => m.id === d.ownerId)?.name ?? 'someone'}. Only they can change who sees it.</p>}
          {!isAdult(me) && hub.context === 'household' && !d.id && <p className="text-xs text-muted">As a simulated child account, things you add here wait for an adult.</p>}
        </div>
      </Drawer>
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete “${d.title}”?`}
        description="It’s removed for everyone it’s shared with. This can’t be undone (reset demo data restores the samples)."
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (d.id) records.remove(d.id);
          setConfirmDelete(false);
          announce(`Deleted: ${d.title}`);
          onClose();
        }}
      />
    </>
  );
}

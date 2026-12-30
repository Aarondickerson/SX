import { useEffect, useState } from 'react';
import { Button, Checkbox, ConfirmDialog, Drawer, Field, Input, Select, SimulatedTag, Textarea, Toggle, useAnnouncer } from '@px/design-system';
import { recordTypesFor } from '../config/library';
import { isAdult, records, usePersonal } from '../data/store';
import type { Hub, LifeRecord, Member, RecordType, Recurrence } from '../data/types';
import { TYPE_LABEL, fromLocalInput, toLocalInput } from './recordUi';

type Draft = Omit<LifeRecord, 'id'> & { id?: string };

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
    if (d.id) {
      const { id, ...rest } = clean;
      records.update(id!, rest);
      announce(`Saved: ${clean.title}`, { tone: 'good' });
    } else {
      records.create(clean);
      announce(clean.pendingApproval ? `Added: ${clean.title}. An adult will approve it (simulated).` : `Added: ${clean.title}`, { tone: 'good' });
    }
    onClose();
  };

  const showAmount = d.type === 'expense' || d.type === 'bill';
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
                  {d.id ? 'Save' : 'Add'}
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
          {d.pendingApproval && <p className="rounded-input bg-elevated px-3 py-2 text-[13px] text-ink-strong">Waiting for an adult to approve (simulated guardian control).</p>}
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
          <Field label="Notes">{(p) => <Textarea {...p} rows={3} value={d.notes ?? ''} disabled={!canEdit} onChange={(e) => set({ notes: e.target.value })} />}</Field>

          {isOwner && (
            <fieldset className="flex flex-col gap-2 rounded-input border border-line p-3">
              <legend className="px-1 text-[13px] font-medium text-ink-strong">Privacy and sharing</legend>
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

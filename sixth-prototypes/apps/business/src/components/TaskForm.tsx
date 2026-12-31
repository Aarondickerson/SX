import { useEffect, useState } from 'react';
import { Button, Field, Input, Modal, Select, Textarea, WriteStatus } from '@px/design-system';
import { newId } from '@px/prototype-data';
import { ROLES } from '../config/roles';
import { createTask, dueFrom, updateTask } from '../domain/actions';
import { useBusiness, useConfig } from '../data/store';
import type { Task } from '../data/types';
import { DUE_LABEL } from '../data/config';
import { useActor } from '../hooks/access';
import { useWrite } from '../hooks/io';
import { fromLocalInput, toLocalInput } from './Page';
import { focusFirstInvalid } from './focusInvalid';

export const OWNERS = [...new Set(ROLES.map((r) => r.person))];

const KIND_LABEL: Record<Task['kind'], string> = { follow_up: 'Follow-up', call: 'Call', confirm: 'Confirm visit', admin: 'Admin' };

interface Props {
  open: boolean;
  onClose: () => void;
  existing?: Task;
  /** Prefills for a new task. */
  defaults?: Partial<Pick<Task, 'title' | 'customerId' | 'inquiryId' | 'kind'>>;
  onSaved?: (t: Task) => void;
}

export function TaskForm({ open, onClose, existing, defaults, onSaved }: Props) {
  const cfg = useConfig();
  const actor = useActor();
  const people = useBusiness((s) => s.customers);
  const write = useWrite();
  const [title, setTitle] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [due, setDue] = useState('');
  const [owner, setOwner] = useState('');
  const [kind, setKind] = useState<Task['kind']>('follow_up');
  const [notes, setNotes] = useState('');
  const [tried, setTried] = useState(false);
  const [idem, setIdem] = useState(() => newId('form'));

  useEffect(() => {
    if (!open) return;
    const who = people.find((c) => c.id === (existing?.customerId ?? defaults?.customerId));
    setTitle(existing?.title ?? defaults?.title ?? (who ? `Follow up with ${who.name}` : ''));
    setCustomerId(existing?.customerId ?? defaults?.customerId ?? '');
    setDue(toLocalInput(existing?.due ?? dueFrom(cfg.preferences.defaultDue)));
    setOwner(existing?.owner ?? actor.name);
    setKind(existing?.kind ?? defaults?.kind ?? 'follow_up');
    setNotes(existing?.notes ?? '');
    setTried(false);
    setIdem(newId('form'));
    write.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existing?.id]);

  const dueIso = fromLocalInput(due);
  const errors = { title: title.trim() ? undefined : 'Describe the follow-up.', due: dueIso ? undefined : 'Pick a due date and time.' };
  const past = dueIso && new Date(dueIso) < new Date();

  const save = async () => {
    setTried(true);
    if (errors.title || errors.due || !dueIso) return focusFirstInvalid();
    const input = { title: title.trim(), customerId: customerId || undefined, due: dueIso, owner, kind, notes: notes.trim() || undefined, inquiryId: existing?.inquiryId ?? defaults?.inquiryId };
    const r = await write.run(() => (existing ? updateTask(existing.id, input, actor.name) : createTask(input, actor.name, idem)), {
      success: existing ? `Saved: ${input.title}` : `Follow-up created: ${input.title}`,
    });
    if (r) {
      onSaved?.(r);
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existing ? 'Edit follow-up' : 'New follow-up'}
      description={existing ? undefined : `Default due time: ${DUE_LABEL[cfg.preferences.defaultDue]} (set in Configuration).`}
      footer={
        <>
          <WriteStatus phase={write.phase === 'saved' ? 'idle' : write.phase} onRetry={save} />
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} loading={write.busy} loadingLabel="Saving…">
            {existing ? 'Save changes' : 'Create follow-up'}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Field label="Follow-up" required error={tried ? errors.title : undefined}>
          {(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={cfg.terms.customer}>
            {(p) => (
              <Select {...p} value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">No {cfg.terms.customer.toLowerCase()}</option>
                {people.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Type">
            {(p) => (
              <Select {...p} value={kind} onChange={(e) => setKind(e.target.value as Task['kind'])}>
                {Object.entries(KIND_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Due" required error={tried ? errors.due : undefined} hint={past ? 'This time has passed, so it will show as overdue.' : undefined}>
            {(p) => <Input {...p} type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />}
          </Field>
          <Field label="Owner">
            {(p) => (
              <Select {...p} value={owner} onChange={(e) => setOwner(e.target.value)}>
                {OWNERS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <Field label="Notes">
          {(p) => <Textarea {...p} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />}
        </Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

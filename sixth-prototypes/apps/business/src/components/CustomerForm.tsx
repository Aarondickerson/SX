import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Checkbox, Field, Input, Modal, Select, Status, Textarea, WriteStatus } from '@px/design-system';
import { newId } from '@px/prototype-data';
import { createCustomer, updateCustomer } from '../domain/actions';
import { identify, needsConfirmation } from '../domain/identify';
import { useBusiness, useConfig } from '../data/store';
import type { Customer } from '../data/types';
import { useActor } from '../hooks/access';
import { useWrite } from '../hooks/io';
import { focusFirstInvalid } from './focusInvalid';

interface Draft {
  name: string;
  phone: string;
  email: string;
  status: Customer['status'];
  tags: string;
  notes: string;
}

const empty: Draft = { name: '', phone: '', email: '', status: 'new', tags: '', notes: '' };

export function validatePerson(d: Pick<Draft, 'name' | 'phone' | 'email'>): Partial<Record<'name' | 'phone' | 'email', string>> {
  const e: Partial<Record<'name' | 'phone' | 'email', string>> = {};
  if (!d.name.trim()) e.name = 'Enter a name.';
  const digits = d.phone.replace(/\D/g, '');
  if (d.phone.trim() && digits.length < 10) e.phone = 'Use a 10-digit phone number, like (281) 555-0100.';
  if (d.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = 'Use an email like name@example.com.';
  if (!d.phone.trim() && !d.email.trim()) e.phone = 'Add a phone number or an email so the office can follow up.';
  return e;
}

/** Create or edit a person. Creating checks for likely duplicates first (advisory; never merges). */
export function CustomerForm({ open, onClose, existing, onSaved }: { open: boolean; onClose: () => void; existing?: Customer; onSaved?: (c: Customer) => void }) {
  const cfg = useConfig();
  const actor = useActor();
  const people = useBusiness((s) => s.customers);
  const write = useWrite();
  const [d, setD] = useState<Draft>(empty);
  const [tried, setTried] = useState(false);
  const [confirmedNew, setConfirmedNew] = useState(false);
  const [idem, setIdem] = useState(() => newId('form'));

  useEffect(() => {
    if (!open) return;
    setD(existing ? { name: existing.name, phone: existing.phone ?? '', email: existing.email ?? '', status: existing.status, tags: existing.tags.join(', '), notes: existing.notes ?? '' } : empty);
    setTried(false);
    setConfirmedNew(false);
    setIdem(newId('form'));
    write.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existing?.id]);

  const errors = validatePerson(d);
  const shown = tried ? errors : {};
  const dupes = useMemo(
    () => (existing ? [] : identify({ name: d.name, phone: d.phone, email: d.email }, people).filter(needsConfirmation)),
    [d.name, d.phone, d.email, people, existing],
  );
  const term = cfg.terms.customer.toLowerCase();

  const save = async () => {
    setTried(true);
    if (Object.keys(errors).length) return focusFirstInvalid();
    if (dupes.length && !confirmedNew) return;
    const input = {
      name: d.name.trim(),
      phone: d.phone.trim() || undefined,
      email: d.email.trim() || undefined,
      status: d.status,
      tags: d.tags.split(',').map((t) => t.trim()).filter(Boolean),
      notes: d.notes.trim() || undefined,
    };
    const r = await write.run(() => (existing ? updateCustomer(existing.id, input, actor.name) : createCustomer(input, actor.name, idem)), {
      success: existing ? `Saved ${input.name}` : `Created ${input.name}`,
    });
    if (r) {
      if (onSaved) onSaved(r);
      else onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existing ? `Edit ${existing.name}` : `New ${term}`}
      description={existing ? undefined : 'Synthetic data only. Nothing leaves this browser.'}
      footer={
        <>
          <WriteStatus phase={write.phase === 'saved' ? 'idle' : write.phase} onRetry={save} />
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} loading={write.busy} loadingLabel="Saving…">
            {existing ? 'Save changes' : `Create ${term}`}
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
        <Field label="Name" required error={shown.name}>
          {(p) => <Input {...p} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} autoComplete="off" />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" error={shown.phone}>
            {(p) => <Input {...p} inputMode="tel" value={d.phone} onChange={(e) => setD({ ...d, phone: e.target.value })} placeholder="(281) 555-0100" />}
          </Field>
          <Field label="Email" error={shown.email}>
            {(p) => <Input {...p} type="email" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} placeholder="name@example.com" />}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status">
            {(p) => (
              <Select {...p} value={d.status} onChange={(e) => setD({ ...d, status: e.target.value as Customer['status'] })}>
                <option value="new">New</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            )}
          </Field>
          <Field label="Tags" hint="Separate with commas">
            {(p) => <Input {...p} value={d.tags} onChange={(e) => setD({ ...d, tags: e.target.value })} />}
          </Field>
        </div>
        <Field label="Notes">
          {(p) => <Textarea {...p} rows={3} value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} />}
        </Field>
        {dupes.length > 0 && (
          <div role="alert" className="rounded-input border border-warn/50 bg-elevated px-3 py-2.5 text-body">
            <p className="font-medium text-ink">This looks like someone already on file.</p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {dupes.map((m) => (
                <li key={m.customer.id} className="flex flex-wrap items-center gap-x-3">
                  <Link to={`/customers/${m.customer.id}`} onClick={onClose} className="font-medium text-accent underline-offset-2 hover:underline">
                    {m.customer.name}
                  </Link>
                  {m.reasons.filter((r) => r.tone !== 'neutral').map((r) => (
                    <Status key={r.label} tone={r.tone}>
                      {r.label}
                    </Status>
                  ))}
                </li>
              ))}
            </ul>
            <Checkbox checked={confirmedNew} onChange={setConfirmedNew} label={`This is a different person — create a new ${term}`} />
          </div>
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

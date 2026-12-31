import { useEffect, useState } from 'react';
import { Button, ConfirmDialog, Field, Input, Modal, Select, SimulatedTag, WriteStatus } from '@px/design-system';
import { at, newId } from '@px/prototype-data';
import { PMS_SOURCE, businessIntelligence } from '../config/intelligence';
import { addMeeting, overlaps, requestVisit } from '../domain/actions';
import { useBusiness, useConfig } from '../data/store';
import { useActor } from '../hooks/access';
import { OPS, useWrite } from '../hooks/io';
import { fmtDateTime, fromLocalInput, toLocalInput } from './Page';
import { focusFirstInvalid } from './focusInvalid';

/**
 * Request a visit from the (simulated) practice system, or add an internal
 * meeting. A request is consequential: it is confirmed first, and it stays
 * "Requested" until the practice system confirms. Never shown as booked.
 */
export function VisitForm({ open, onClose, customerId, mode = 'visit' }: { open: boolean; onClose: () => void; customerId?: string; mode?: 'visit' | 'internal' }) {
  const cfg = useConfig();
  const actor = useActor();
  const people = useBusiness((s) => s.customers);
  const write = useWrite();
  const [who, setWho] = useState('');
  const [title, setTitle] = useState('');
  const [start, setStart] = useState('');
  const [minutes, setMinutes] = useState(45);
  const [tried, setTried] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [idem, setIdem] = useState(() => newId('req'));

  useEffect(() => {
    if (!open) return;
    setWho(customerId ?? '');
    setTitle(mode === 'internal' ? 'Team meeting' : 'Cleaning & exam');
    setStart(toLocalInput(at(1, 10)));
    setMinutes(mode === 'internal' ? 30 : 45);
    setTried(false);
    setConfirming(false);
    setIdem(newId('req'));
    write.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const startIso = fromLocalInput(start);
  const endIso = startIso ? new Date(new Date(startIso).getTime() + minutes * 60000).toISOString() : undefined;
  const conflicts = startIso && endIso ? overlaps(startIso, endIso) : [];
  const errors = {
    who: mode === 'visit' && !who ? `Choose a ${cfg.terms.customer.toLowerCase()}.` : undefined,
    title: title.trim() ? undefined : 'Add a short description.',
    start: !startIso ? 'Pick a time.' : new Date(startIso) < new Date() ? 'Pick a time in the future.' : undefined,
  };
  const valid = !errors.who && !errors.title && !errors.start;
  const pmsUp = businessIntelligence.isSourceAvailable(PMS_SOURCE);
  const personName = people.find((c) => c.id === who)?.name;

  const submit = () => {
    setTried(true);
    if (!valid) return focusFirstInvalid();
    if (mode === 'internal') void send();
    else setConfirming(true);
  };

  const send = async () => {
    setConfirming(false);
    if (!startIso) return;
    if (mode === 'internal') {
      const r = await write.run(() => addMeeting(title.trim(), startIso, minutes, actor.name), { success: `Meeting added: ${title.trim()}` });
      if (r) onClose();
      return;
    }
    const r = await write.run(
      () => {
        if (!pmsUp) throw new Error('pms offline');
        return requestVisit(who, title.trim(), startIso, minutes, actor.name, idem);
      },
      { op: OPS.pms, success: `Request sent for ${personName}. Status: Requested, not booked.` },
    );
    if (r) onClose();
  };

  return (
    <>
      <Modal
        open={open && !confirming}
        onClose={onClose}
        title={mode === 'internal' ? 'Add internal meeting' : 'Request appointment'}
        description={mode === 'internal' ? 'Internal meetings stay in this workspace and are not sent to the practice system.' : 'Sends a request to the practice system. It is not a booking until the practice system confirms.'}
        footer={
          <>
            <WriteStatus phase={write.phase === 'saved' ? 'idle' : write.phase} onRetry={send} />
            <Button variant="quiet" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" onClick={submit} loading={write.busy} loadingLabel="Sending…">
              {mode === 'internal' ? 'Add meeting' : 'Review request'}
            </Button>
          </>
        }
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {mode === 'visit' && (
            <>
              <div className="flex items-center gap-2 text-caption text-muted">
                <SimulatedTag>Practice system</SimulatedTag>
                {pmsUp ? 'Connected (simulated)' : 'Offline — requests will fail until it reconnects'}
              </div>
              <Field label={cfg.terms.customer} required error={tried ? errors.who : undefined}>
                {(p) => (
                  <Select {...p} value={who} onChange={(e) => setWho(e.target.value)}>
                    <option value="">Choose…</option>
                    {people.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </>
          )}
          <Field label={mode === 'internal' ? 'Meeting' : 'Visit type'} required error={tried ? errors.title : undefined}>
            {(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <Field label={mode === 'internal' ? 'Starts' : 'Requested time'} required error={tried ? errors.start : undefined}>
              {(p) => <Input {...p} type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />}
            </Field>
            <Field label="Length">
              {(p) => (
                <Select {...p} value={String(minutes)} onChange={(e) => setMinutes(Number(e.target.value))}>
                  {[15, 30, 45, 60, 90].map((m) => (
                    <option key={m} value={m}>
                      {m} min
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
          {conflicts.length > 0 && (
            <p role="status" className="rounded-input border border-warn/50 bg-elevated px-3 py-2 text-body text-ink">
              Overlaps {conflicts.map((c) => `"${c.title}" at ${fmtDateTime.format(new Date(c.start))}`).join(', ')}. You can still send it; the practice system decides.
            </p>
          )}
          {write.phase === 'failed' && write.error && <p className="text-body text-bad-text">{write.error}</p>}
          <button type="submit" hidden />
        </form>
      </Modal>
      <ConfirmDialog
        open={confirming}
        title="Send this request?"
        description={`Requests "${title}" for ${personName} at ${startIso ? fmtDateTime.format(new Date(startIso)) : ''}. It shows as Requested until the practice system confirms. No message is sent to the ${cfg.terms.customer.toLowerCase()}.`}
        confirmLabel="Send request"
        onConfirm={send}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}

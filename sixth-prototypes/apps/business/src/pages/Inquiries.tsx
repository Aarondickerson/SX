import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, EmptyState, Field, FilterChips, Icon, Input, Modal, Page, PageHeader, Select, SimulatedTag, Status, Textarea, WriteStatus } from '@px/design-system';
import { useBusiness, useConfig } from '../data/store';
import type { Inquiry, InquirySource } from '../data/types';
import { addInquiry } from '../domain/actions';
import { useActor, useCan } from '../hooks/access';
import { useLoad, useWrite } from '../hooks/io';
import { LoadGate, fmtDateTime } from '../components/Page';
import { validatePerson } from '../components/CustomerForm';
import { focusFirstInvalid } from '../components/focusInvalid';
import { ShowMore, useCapped } from '../components/ShowMore';

export const SOURCE_LABEL: Record<InquirySource, string> = { web_form: 'Web form', phone: 'Phone', referral: 'Referral', walk_in: 'Walk-in' };
export const INQ_STATUS = { new: { tone: 'accent', label: 'Needs review' }, linked: { tone: 'good', label: 'Linked' }, closed: { tone: 'neutral', label: 'Closed' } } as const;

export function InquiriesPage() {
  const cfg = useConfig();
  const s = useBusiness((x) => x);
  const { phase, retry } = useLoad('inquiries');
  const canReview = useCan('business.inquiry.review').allowed;
  const [status, setStatus] = useState<'all' | Inquiry['status']>('new');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return s.inquiries
      .filter((i) => status === 'all' || i.status === status)
      .filter((i) => !n || i.name.toLowerCase().includes(n) || i.reason.toLowerCase().includes(n) || (i.phone ?? '').includes(n))
      .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  }, [s.inquiries, status, q]);
  const cap = useCapped(rows, 25, `${status}|${q}`);
  const count = (st: Inquiry['status']) => s.inquiries.filter((i) => i.status === st).length;

  return (
    <Page>
      <PageHeader
        title="Inquiries"
        description={`Review each inquiry: identify the ${cfg.terms.customer.toLowerCase()}, then assign a follow-up.`}
        actions={
          canReview && (
            <Button icon="plus" onClick={() => setAdding(true)}>
              Add test inquiry
            </Button>
          )
        }
      />
      <div className="flex flex-col gap-3">
        <Input aria-label="Search inquiries" placeholder="Search by name, reason or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <FilterChips
          label="Inquiry status"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'new', label: 'Needs review', count: count('new') },
            { value: 'linked', label: 'Linked', count: count('linked') },
            { value: 'closed', label: 'Closed', count: count('closed') },
            { value: 'all', label: 'All', count: s.inquiries.length },
          ]}
        />
      </div>
      <LoadGate phase={phase} retry={retry} label="inquiries">
        {rows.length ? (
          <>
            <ul role="list" aria-label="Inquiries" className="divide-y divide-line border-y border-line">
              {cap.visible.map((i) => (
                <li key={i.id}>
                  <Link to={`/inquiries/${i.id}`} className="grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-4 px-1 py-2.5 hover:bg-elevated">
                    <span className="min-w-0">
                      <span className="block text-body font-medium text-ink">
                        {i.name} <span className="font-normal text-muted">· {SOURCE_LABEL[i.source]}</span>
                      </span>
                      <span className="block truncate text-caption text-muted">{i.reason}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="hidden font-mono text-caption text-muted tabular sm:inline">{fmtDateTime.format(new Date(i.receivedAt))}</span>
                      <Status tone={INQ_STATUS[i.status].tone}>{INQ_STATUS[i.status].label}</Status>
                      <Icon name="chevronRight" size={16} className="text-muted" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <ShowMore cap={cap} noun="inquiries" />
          </>
        ) : (
          <EmptyState icon="inbox" title={status === 'new' && !q ? 'All caught up' : 'No inquiries match'} body={status === 'new' && !q ? 'New web-form and phone inquiries land here for review.' : 'Try another filter or search.'} />
        )}
      </LoadGate>
      <AddInquiry open={adding} onClose={() => setAdding(false)} />
    </Page>
  );
}

/** Stands in for the web form / phone intake, which is not connected in PX-01. */
function AddInquiry({ open, onClose }: { open: boolean; onClose: () => void }) {
  const actor = useActor();
  const write = useWrite();
  const [d, setD] = useState({ name: '', phone: '', email: '', source: 'web_form' as InquirySource, reason: '' });
  const [tried, setTried] = useState(false);
  const e = { ...validatePerson(d), reason: d.reason.trim() ? undefined : 'Say what they asked for.' };
  const save = async () => {
    setTried(true);
    if (e.name || e.phone || e.email || e.reason) return focusFirstInvalid();
    const r = await write.run(() => addInquiry({ name: d.name.trim(), phone: d.phone.trim() || undefined, email: d.email.trim() || undefined, source: d.source, reason: d.reason.trim() }, actor.name), {
      success: `Inquiry from ${d.name.trim()} added`,
    });
    if (r) {
      setD({ name: '', phone: '', email: '', source: 'web_form', reason: '' });
      setTried(false);
      onClose();
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add test inquiry"
      description="Simulates a web-form or phone inquiry. Use made-up details only."
      footer={
        <>
          <WriteStatus phase={write.phase === 'saved' ? 'idle' : write.phase} onRetry={save} />
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} loading={write.busy}>
            Add inquiry
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          void save();
        }}
      >
        <SimulatedTag>Intake</SimulatedTag>
        <Field label="Name" required error={tried ? e.name : undefined}>
          {(p) => <Input {...p} value={d.name} onChange={(ev) => setD({ ...d, name: ev.target.value })} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" error={tried ? e.phone : undefined}>
            {(p) => <Input {...p} value={d.phone} onChange={(ev) => setD({ ...d, phone: ev.target.value })} placeholder="(281) 555-0100" />}
          </Field>
          <Field label="Email" error={tried ? e.email : undefined}>
            {(p) => <Input {...p} value={d.email} onChange={(ev) => setD({ ...d, email: ev.target.value })} />}
          </Field>
        </div>
        <Field label="Source">
          {(p) => (
            <Select {...p} value={d.source} onChange={(ev) => setD({ ...d, source: ev.target.value as InquirySource })}>
              {Object.entries(SOURCE_LABEL).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="What they asked for" required error={tried ? e.reason : undefined}>
          {(p) => <Textarea {...p} rows={2} value={d.reason} onChange={(ev) => setD({ ...d, reason: ev.target.value })} />}
        </Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

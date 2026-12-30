import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Checkbox, cn, EmptyState, Field, Icon, Modal, Page, PermissionNote, Select, SimulatedTag, Status, TaskList, WriteStatus } from '@px/design-system';
import { useBusiness, useConfig } from '../data/store';
import { associateInquiry, closeInquiry, createFromInquiry, reopenInquiry, unlinkInquiry } from '../domain/actions';
import { DUPLICATE_GATE, identify, needsConfirmation, type PossibleMatch } from '../domain/identify';
import { useActor, useCan, useRole } from '../hooks/access';
import { useLoad, useWrite } from '../hooks/io';
import { useToggleTask } from '../hooks/useToggleTask';
import { useShell, useSixthContext } from '../shell/BusinessShell';
import { LoadGate, fmtDateTime } from '../components/Page';
import { TaskForm } from '../components/TaskForm';
import { VisitForm } from '../components/VisitForm';
import { byDue, toTaskItem } from '../components/taskItems';
import { INQ_STATUS, SOURCE_LABEL } from './Inquiries';

const CLOSE_REASONS = ['Handled, no follow-up needed', 'Not a patient inquiry', 'Duplicate of another inquiry', 'Could not reach'];

function strength({ score, exactName }: PossibleMatch) {
  if (score >= DUPLICATE_GATE) return { tone: 'good' as const, label: 'Likely the same person' };
  if (exactName) return { tone: 'warn' as const, label: 'Same name' };
  if (score >= 0.4) return { tone: 'warn' as const, label: 'Possible match' };
  return { tone: 'neutral' as const, label: 'Weak match' };
}

function Step({ n, title, done, children, id }: { n: number; title: string; done?: boolean; children: React.ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="grid grid-cols-[32px_1fr] gap-x-3">
      <span aria-hidden className={cn('mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-semibold', done ? 'bg-good/15 text-good-text' : 'bg-elevated text-ink-strong')}>
        {done ? <Icon name="check" size={15} /> : n}
      </span>
      <div className="min-w-0">
        <h2 id={id} tabIndex={-1} className="text-[17px] font-semibold text-ink">
          {title}
          {done && <span className="sr-only"> (done)</span>}
        </h2>
        <div className="mt-3">{children}</div>
      </div>
    </section>
  );
}

export function InquiryReviewPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const cfg = useConfig();
  const role = useRole();
  const actor = useActor();
  const { askSixth, sixthEnabled } = useShell();
  const s = useBusiness((x) => x);
  const inq = s.inquiries.find((x) => x.id === id);
  const { phase, retry } = useLoad(`inquiry-${id}`);
  const write = useWrite();
  const { toggle } = useToggleTask();
  const canReview = useCan('business.inquiry.review').allowed;
  const canTasks = useCan('business.task.create').allowed;
  const canRequest = useCan('business.appointment.request').allowed;
  const [taskOpen, setTaskOpen] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeReason, setCloseReason] = useState(CLOSE_REASONS[0]);
  const [differentPerson, setDifferentPerson] = useState(false);
  useSixthContext(inq ? { label: `Inquiry from ${inq.name}`, recordId: inq.id, route: `/inquiries/${inq.id}` } : null);

  // The pressed button unmounts once the inquiry is linked, so move focus on to the next step.
  const focusNextStep = (r: unknown) => {
    if (r !== undefined) requestAnimationFrame(() => document.getElementById('step-follow')?.focus());
  };
  const matches = useMemo(() => (inq ? identify(inq, s.customers) : []), [inq, s.customers]);
  const term = cfg.terms.customer.toLowerCase();

  if (!inq)
    return (
      <Page width="reading">
        <EmptyState icon="search" title="This inquiry isn't on file" body="It may have been reset with the prototype data." action={<Button onClick={() => navigate('/inquiries')}>Back to Inquiries</Button>} />
      </Page>
    );

  const person = s.customers.find((c) => c.id === inq.customerId);
  const followUps = s.tasks.filter((t) => t.inquiryId === inq.id || (person && t.customerId === person.id && !t.done)).sort(byDue);
  const gated = matches.some(needsConfirmation);
  const closed = inq.status === 'closed';

  return (
    <Page width="reading">
      <nav aria-label="Breadcrumb" className="text-sm">
        <Link to="/inquiries" className="inline-flex min-h-control-sm items-center gap-1 text-ink-strong underline-offset-2 hover:underline">
          <Icon name="chevronLeft" size={16} />
          Inquiries
        </Link>
      </nav>
      <LoadGate phase={phase} retry={retry} label="this inquiry">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="eyebrow mb-1">
              {SOURCE_LABEL[inq.source]} inquiry · {fmtDateTime.format(new Date(inq.receivedAt))}
            </div>
            <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-ink">{inq.name}</h1>
            <p className="mt-1 text-[15px] text-ink">“{inq.reason}”</p>
            <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-ink-strong">
              {inq.phone && <span className="font-mono tabular">{inq.phone}</span>}
              {inq.email && <span>{inq.email}</span>}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Status tone={INQ_STATUS[inq.status].tone}>{INQ_STATUS[inq.status].label}</Status>
            {sixthEnabled && !closed && (
              <Button size="sm" icon="sparkle" onClick={() => askSixth('Follow up tomorrow')}>
                Ask Sixth
              </Button>
            )}
          </div>
        </header>

        {!canReview && <PermissionNote role={role.label} what="Reviewing inquiries" />}

        {closed ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-input border border-line bg-surface px-4 py-3 text-sm">
            <span>Closed: {inq.closedReason}</span>
            {canReview && (
              <Button size="sm" onClick={() => void write.run(() => reopenInquiry(inq.id, actor.name), { success: 'Inquiry reopened for review' })}>
                Reopen
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            <Step n={1} id="step-who" title={`Who is this? Identify the ${term}`} done={!!person}>
              {person ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-input border border-line bg-surface px-4 py-3">
                  <span className="inline-flex items-center gap-2 text-sm">
                    <Icon name="link" size={16} className="text-accent" />
                    <span>
                      {inq.resolution === 'created' ? 'New record created for ' : 'Associated with '}
                      <Link to={`/customers/${person.id}`} className="inline-flex min-h-control-sm items-center font-medium text-accent underline-offset-2 hover:underline">
                        {person.name}
                      </Link>
                      <span className="text-muted"> · by {inq.resolvedBy} · not merged</span>
                    </span>
                  </span>
                  {canReview && inq.resolution === 'associated' && (
                    <Button size="sm" variant="quiet" onClick={() => void write.run(() => unlinkInquiry(inq.id, actor.name), { success: 'Unlinked. Both records are unchanged.' })}>
                      Unlink
                    </Button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-sm text-muted">Sixth checks phone, email and name against people on file. It's advice: nothing is linked until you choose.</p>
                  {matches.length ? (
                    <ul role="list" aria-label="Possible matches" className="flex flex-col gap-2">
                      {matches.map((m) => {
                        const st = strength(m);
                        return (
                          <li key={m.customer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-input border border-line bg-surface px-4 py-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-3">
                                <Link to={`/customers/${m.customer.id}`} className="inline-flex min-h-control-sm items-center text-sm font-medium text-ink underline-offset-2 hover:underline">
                                  {m.customer.name}
                                </Link>
                                <Status tone={st.tone}>{st.label}</Status>
                              </div>
                              <ul className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted">
                                {m.reasons.map((r) => (
                                  <li key={r.label}>{r.label}</li>
                                ))}
                              </ul>
                            </div>
                            {canReview && (
                              <Button
                                size="sm"
                                variant={st.tone === 'good' ? 'primary' : 'secondary'}
                                icon="link"
                                aria-label={`Link to ${m.customer.name}`}
                                onClick={() => void write.run(() => associateInquiry(inq.id, m.customer.id, actor.name), { success: `Linked to ${m.customer.name}` }).then(focusNextStep)}
                              >
                                Link to {m.customer.name.split(' ')[0]}
                              </Button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="rounded-input border border-line bg-surface px-4 py-3 text-sm text-ink-strong">No one on file matches this phone, email or name.</p>
                  )}
                  {canReview && (
                    <div className="flex flex-col gap-2">
                      {gated && <Checkbox checked={differentPerson} onChange={setDifferentPerson} label={`I checked: this is a different person`} />}
                      <div>
                        <Button
                          variant={matches.length ? 'secondary' : 'primary'}
                          icon="plus"
                          disabled={gated && !differentPerson}
                          onClick={() => void write.run(() => createFromInquiry(inq.id, { name: inq.name, phone: inq.phone, email: inq.email }, actor.name), { success: (c) => `Created ${c.name}` }).then(focusNextStep)}
                        >
                          Create new {term}
                        </Button>
                        {gated && !differentPerson && <p className="mt-1 text-xs text-muted">Someone on file matches strongly or has the same name, so confirm this is someone new first.</p>}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Step>

            <Step n={2} id="step-follow" title="Assign a follow-up" done={followUps.some((t) => t.inquiryId === inq.id)}>
              {!person ? (
                <p className="text-sm text-muted">Identify the {term} first so the follow-up lands on their record and in Today.</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {followUps.length > 0 && <TaskList items={followUps.map((t) => toTaskItem(t, s.customers, { showPerson: false }))} onToggle={toggle} label="Follow-ups for this inquiry" />}
                  {canTasks && (
                    <div className="flex flex-wrap gap-2">
                      <Button variant={followUps.some((t) => t.inquiryId === inq.id) ? 'secondary' : 'primary'} icon="plus" onClick={() => setTaskOpen(true)}>
                        Create follow-up
                      </Button>
                    </div>
                  )}
                  {followUps.some((t) => t.inquiryId === inq.id) && (
                    <p className="text-sm text-ink-strong">
                      Shows in{' '}
                      <Link to="/today" className="font-medium text-accent underline-offset-2 hover:underline">
                        Today
                      </Link>{' '}
                      for its owner when due, and on{' '}
                      <Link to={`/customers/${person.id}?tab=follow-ups`} className="font-medium text-accent underline-offset-2 hover:underline">
                        {person.name}'s record
                      </Link>
                      .
                    </p>
                  )}
                </div>
              )}
            </Step>

            <Step n={3} id="step-visit" title="Optional: request an appointment">
              {!person ? (
                <p className="text-sm text-muted">Available once the {term} is identified.</p>
              ) : canRequest ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Button icon="calendar" onClick={() => setVisitOpen(true)}>
                    Request appointment
                  </Button>
                  <span className="flex items-center gap-2 text-xs text-muted">
                    <SimulatedTag>Practice system</SimulatedTag> Requested until the practice system confirms.
                  </span>
                </div>
              ) : (
                <PermissionNote role={role.label} what="Requesting appointments" />
              )}
            </Step>

            {canReview && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                <p className="text-sm text-muted">Done with this inquiry, or it doesn't need action?</p>
                <Button variant="quiet" onClick={() => setClosing(true)}>
                  Close inquiry
                </Button>
              </div>
            )}
          </div>
        )}
        <WriteStatus phase={write.phase} onRetry={write.retry} />
      </LoadGate>

      {person && <TaskForm open={taskOpen} onClose={() => setTaskOpen(false)} defaults={{ customerId: person.id, inquiryId: inq.id, title: `Follow up with ${person.name}: ${inq.reason.toLowerCase()}` }} />}
      {person && <VisitForm open={visitOpen} onClose={() => setVisitOpen(false)} customerId={person.id} />}
      <Modal
        open={closing}
        onClose={() => setClosing(false)}
        title="Close this inquiry?"
        description="Closed inquiries leave the review queue. You can reopen them later."
        footer={
          <>
            <Button variant="quiet" onClick={() => setClosing(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setClosing(false);
                void write.run(() => closeInquiry(inq.id, closeReason, actor.name), { success: 'Inquiry closed' });
              }}
            >
              Close inquiry
            </Button>
          </>
        }
      >
        <Field label="Reason">
          {(p) => (
            <Select {...p} value={closeReason} onChange={(e) => setCloseReason(e.target.value)}>
              {CLOSE_REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          )}
        </Field>
      </Modal>
    </Page>
  );
}

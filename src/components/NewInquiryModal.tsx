import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Modal } from './ui/overlay';
import { Button, Field, Input } from './ui/primitives';
import { WriteStatus } from './ui/WriteStatus';
import { IdentificationPanel } from './intake/IdentificationPanel';
import { useSession } from '@/lib/session';
import { useContactsData, useIntakeInquiry } from '@/lib/data';
import { PermissionError } from '@/lib/backend';
import { describeAsync } from '@/lib/writeState';
import { hasIdentifyInput, identifyMatches, unresolvedMatches } from '@/lib/identify';
import { fullName } from '@/lib/format';
import type { ConsentStatus, ID, LeadSource } from '@/lib/types';

const schema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  phone: z.string().min(7, 'Enter a valid phone'),
  email: z.string().email('Enter a valid email').or(z.literal('')),
  source: z.enum(['web_form', 'phone', 'referral', 'walk_in', 'google_ads', 'meta_ads', 'unknown']),
  serviceInterest: z.string().optional(),
  consent: z.enum(['opted_in', 'opted_out', 'unknown']),
});

const sources: { value: LeadSource; label: string }[] = [
  { value: 'web_form', label: 'Web form' },
  { value: 'phone', label: 'Phone' },
  { value: 'referral', label: 'Referral' },
  { value: 'walk_in', label: 'Walk-in' },
  { value: 'google_ads', label: 'Google Ads' },
  { value: 'meta_ads', label: 'Meta Ads' },
  { value: 'unknown', label: 'Unknown' },
];

export function NewInquiryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { locationId, location, user } = useSession();
  const {
    contacts,
    isLoading: contactsLoading,
    isError: contactsError,
    refetch: refetchContacts,
  } = useContactsData(locationId);
  const { submit: submitInquiry, isPending, error: submitError } = useIntakeInquiry();
  const nav = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [source, setSource] = useState<LeadSource>('web_form');
  const [serviceInterest, setServiceInterest] = useState('');
  const [consent, setConsent] = useState<ConsentStatus>('unknown');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [reviewed, setReviewed] = useState<ReadonlySet<ID>>(new Set());
  const fieldRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Identification (SIXTH-641): advisory, read-only. Runs over the contacts the
  // caller is already authorized to read and never writes anything.
  const query = { firstName, lastName, phone, email };
  const matches = useMemo(
    () => identifyMatches({ firstName, lastName, phone, email }, contacts),
    [contacts, firstName, lastName, phone, email],
  );
  const identifyStatus = !hasIdentifyInput(query)
    ? 'idle'
    : contactsLoading
      ? 'loading'
      : contactsError
        ? 'error'
        : 'ready';
  const unresolved = identifyStatus === 'ready' ? unresolvedMatches(matches, reviewed) : [];

  function toggleReviewed(id: ID) {
    setReviewed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const scopeLoc = locationId && locationId !== 'all' ? locationId : 'creekside';

  function reset() {
    setFirstName('');
    setLastName('');
    setPhone('');
    setEmail('');
    setSource('web_form');
    setServiceInterest('');
    setConsent('unknown');
    setErrors({});
    setReviewed(new Set());
  }

  async function submit() {
    const parsed = schema.safeParse({ firstName, lastName, phone, email, source, serviceInterest, consent });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => (errs[String(i.path[0])] = i.message));
      setErrors(errs);
      // Move focus to the first field in error so the validation summary is
      // reachable without a mouse (spec §6).
      const firstErr = ['firstName', 'lastName', 'phone', 'email'].find((k) => errs[k]);
      if (firstErr) fieldRefs.current[firstErr]?.focus();
      return;
    }
    try {
      // Server re-validates and processes exactly once (idempotency key); the
      // demo path writes synchronously. Both return the new contact id.
      const id = await submitInquiry({
        locationId: scopeLoc,
        firstName,
        lastName,
        phone,
        email,
        source,
        serviceInterest,
        consent,
        ownerId: user?.id,
      });
      reset();
      onClose();
      nav(`/patients/${id}`);
    } catch {
      // Error surfaced inline via submitError; nothing was persisted on a
      // server-side rollback, so the form state is preserved for retry.
    }
  }

  // Strict server-authoritative pending: never report success before the
  // server confirms. On a rolled-back write nothing persisted and the form is
  // preserved for retry (the idempotency key is reused — see useIntakeInquiry).
  const writeState = describeAsync({
    isPending,
    error: submitError,
    isPermission: submitError instanceof PermissionError,
    messages: {
      submitting: 'Saving the inquiry…',
      error: 'Couldn’t save the inquiry — nothing was created. Please retry.',
      permissionDenied: 'You can’t create inquiries for this location.',
    },
  });

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="New inquiry"
      subtitle={`New lead · ${location?.name ?? 'Creekside'}`}
      footer={
        <div className="flex flex-col gap-3">
          {unresolved.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-warn-text">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-warn" aria-hidden />
              {unresolved.length === 1
                ? `Review the possible match (${fullName(unresolved[0].contact)}) before saving`
                : `Review ${unresolved.length} possible matches before saving`}
            </div>
          )}
          <WriteStatus state={writeState} />
          <div className="flex justify-end gap-2.5">
            <Button
              variant="ghost"
              onClick={() => {
                reset();
                onClose();
              }}
            >
              Cancel
            </Button>
            <Button onClick={submit} disabled={unresolved.length > 0} loading={isPending}>
              Create inquiry
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" required error={errors.firstName}>
            <Input ref={(el) => (fieldRefs.current.firstName = el)} value={firstName} onChange={(e) => setFirstName(e.target.value)} invalid={!!errors.firstName} />
          </Field>
          <Field label="Last name" required error={errors.lastName}>
            <Input ref={(el) => (fieldRefs.current.lastName = el)} value={lastName} onChange={(e) => setLastName(e.target.value)} invalid={!!errors.lastName} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone" required error={errors.phone}>
            <Input ref={(el) => (fieldRefs.current.phone = el)} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(555) 000-0000" invalid={!!errors.phone} />
          </Field>
          <Field label="Email" error={errors.email}>
            <Input ref={(el) => (fieldRefs.current.email = el)} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.com" invalid={!!errors.email} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Source">
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as LeadSource)}
              className="h-11 rounded-[11px] border border-line bg-surface px-3 text-[15px] text-ink-pri focus:border-accent"
            >
              {sources.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Consent" hint="Unknown is never treated as opt-in">
            <select
              value={consent}
              onChange={(e) => setConsent(e.target.value as ConsentStatus)}
              className="h-11 rounded-[11px] border border-line bg-surface px-3 text-[15px] text-ink-pri focus:border-accent"
            >
              <option value="unknown">Unknown</option>
              <option value="opted_in">Opted in</option>
              <option value="opted_out">Opted out</option>
            </select>
          </Field>
        </div>
        <Field label="Service interest">
          <Input value={serviceInterest} onChange={(e) => setServiceInterest(e.target.value)} placeholder="e.g. New patient — cleaning" />
        </Field>

        <IdentificationPanel
          status={identifyStatus}
          matches={matches}
          reviewed={reviewed}
          onToggleReviewed={toggleReviewed}
          onRetry={refetchContacts}
        />
      </div>
    </Modal>
  );
}

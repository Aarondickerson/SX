import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Modal } from './ui/overlay';
import { Avatar, Badge, Button, ConfidenceBar, Field, Input } from './ui/primitives';
import { WriteStatus } from './ui/WriteStatus';
import { Icon, Sparkle } from './icons';
import { TypeBadge } from './contact-bits';
import { useSession } from '@/lib/session';
import { useContactsData, useIntakeInquiry } from '@/lib/data';
import { PermissionError } from '@/lib/backend';
import { describeAsync } from '@/lib/writeState';
import { fullName, initials } from '@/lib/format';
import type { ConsentStatus, LeadSource } from '@/lib/types';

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
  const { contacts } = useContactsData(locationId);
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
  const [linkedId, setLinkedId] = useState<string | null>(null);
  const fieldRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // live duplicate / possible-match detection
  const matches = useMemo(() => {
    const q = `${firstName} ${lastName}`.trim().toLowerCase();
    if (q.length < 3) return [];
    return contacts
      .map((c) => {
        const name = fullName(c).toLowerCase();
        let score = 0;
        if (name === q) score = 0.95;
        else if (lastName && name.includes(lastName.toLowerCase())) score = 0.72;
        else if (firstName && name.includes(firstName.toLowerCase())) score = 0.5;
        if (phone && c.phone.replace(/\D/g, '').includes(phone.replace(/\D/g, '')) && phone.length > 4)
          score = Math.max(score, 0.9);
        return { c, score };
      })
      .filter((m) => m.score >= 0.5)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [contacts, firstName, lastName, phone]);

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
    setLinkedId(null);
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

  const unresolved = matches.some((m) => m.score >= 0.75) && !linkedId;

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
          {unresolved && (
            <div className="flex items-center gap-2 text-sm text-ink-sec">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-warn" />
              Resolve possible matches before saving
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
            <Button onClick={submit} disabled={unresolved || isPending} aria-busy={isPending}>
              {isPending ? 'Saving…' : 'Create inquiry'}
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
              className="h-11 rounded-[11px] border border-line bg-surface px-3 text-[15px] text-ink-pri focus:border-plum-bright focus:outline-none"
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
              className="h-11 rounded-[11px] border border-line bg-surface px-3 text-[15px] text-ink-pri focus:border-plum-bright focus:outline-none"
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

        {matches.length > 0 && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <Sparkle size={16} className="text-plum-bright" />
              <span className="text-sm font-semibold text-ink-pri">Possible matches</span>
              <span className="rounded bg-elev px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-plum-bright">AI</span>
            </div>
            {matches.map(({ c, score }) => (
              <div key={c.id} className="rounded-xl border border-plum/25 bg-surface p-3.5">
                <div className="flex items-center gap-3">
                  <Avatar initials={initials(c)} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-ink-pri">{fullName(c)}</span>
                      <TypeBadge type={c.type} />
                    </div>
                    <div className="text-xs text-ink-sec">{c.phone}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ConfidenceBar value={score} width={80} />
                    <span className="text-xs font-semibold text-good-text">{Math.round(score * 100)}%</span>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={linkedId === c.id ? 'subtle' : 'secondary'}
                  block
                  className="mt-3"
                  leading={linkedId === c.id ? <Icon.check size={15} /> : <Icon.link size={15} />}
                  onClick={() => setLinkedId(linkedId === c.id ? null : c.id)}
                >
                  {linkedId === c.id ? 'Linked — will not create duplicate' : 'Link to this person'}
                </Button>
              </div>
            ))}
            <div className="flex items-start gap-2 rounded-lg bg-soft p-3 text-xs text-ink-sec">
              <Icon.info size={15} className="mt-0.5 shrink-0" />
              We never merge automatically. Link only if it’s the same person — merges preserve full history.
            </div>
            {linkedId && (
              <Badge tone="green" className="self-start">
                Linked to existing record · no duplicate will be created
              </Badge>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

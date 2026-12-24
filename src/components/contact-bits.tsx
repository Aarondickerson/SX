import { Badge } from './ui/primitives';
import type { ConsentStatus, Contact, LeadSource, Provenance } from '@/lib/types';

export function TypeBadge({ type }: { type: Contact['type'] }) {
  return type === 'patient' ? (
    <Badge tone="green" dot>
      Patient
    </Badge>
  ) : (
    <Badge tone="accent" dot>
      Inquiry
    </Badge>
  );
}

const sourceLabels: Record<LeadSource, string> = {
  web_form: 'Web form',
  phone: 'Phone',
  referral: 'Referral',
  walk_in: 'Walk-in',
  google_ads: 'Google Ads',
  meta_ads: 'Meta Ads',
  import: 'Import',
  unknown: 'Unknown',
};

export function sourceLabel(s: LeadSource, p?: Provenance): string {
  const base = sourceLabels[s];
  if (p === 'reported') return `${base} · reported`;
  if (p === 'unknown') return 'Unknown';
  return base;
}

export function ConsentBadge({ consent }: { consent: ConsentStatus }) {
  if (consent === 'opted_in') return <Badge tone="green">Opted in</Badge>;
  if (consent === 'opted_out') return <Badge tone="red">Opted out</Badge>;
  return <Badge tone="amber">Consent unknown</Badge>;
}

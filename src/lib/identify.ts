/**
 * Inquiry identification (SIXTH-641, D04-2 step 1).
 *
 * Advisory and read-only: given what the user has typed so far and the
 * contacts the caller is already authorized to read (RLS-scoped in Supabase
 * mode), rank possible existing-customer matches and explain why. Nothing here
 * links, merges or writes anything — association (SIXTH-642) and full record
 * merge (SIXTH-650) are separate, explicit actions.
 */
import type { Contact, ID } from './types';
import { fullName } from './format';

/** A match at or above this confidence blocks save until the user reviews it. */
export const UNRESOLVED_THRESHOLD = 0.75;
/** Below this a candidate is noise and is not shown. */
const SHOW_THRESHOLD = 0.5;
const MAX_MATCHES = 3;

export type ReasonKind = 'match' | 'partial' | 'differs';

export interface MatchReason {
  label: string;
  kind: ReasonKind;
}

export interface PossibleMatch {
  contact: Contact;
  /** 0..1 */
  score: number;
  reasons: MatchReason[];
}

export interface IdentifyQuery {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
}

const digits = (s: string) => s.replace(/\D/g, '');
/** Compare on the last 10 digits so "+1 (555) …" and "555-…" agree. */
const phoneKey = (s: string) => digits(s).slice(-10);

/** True once there is enough input to look for anyone. */
export function hasIdentifyInput(q: IdentifyQuery): boolean {
  const name = `${q.firstName} ${q.lastName}`.trim();
  return name.length >= 3 || digits(q.phone).length >= 7 || q.email.includes('@');
}

export function identifyMatches(q: IdentifyQuery, contacts: Contact[]): PossibleMatch[] {
  if (!hasIdentifyInput(q)) return [];
  const first = q.firstName.trim().toLowerCase();
  const last = q.lastName.trim().toLowerCase();
  const typedName = `${first} ${last}`.trim();
  const typedPhone = phoneKey(q.phone);
  const typedEmail = q.email.trim().toLowerCase();

  return contacts
    .filter((c) => !c.archived)
    .map((c) => {
      const reasons: MatchReason[] = [];
      let nameScore = 0;
      const name = fullName(c).toLowerCase();
      if (typedName.length >= 3 && name === typedName) {
        nameScore = 0.85;
        reasons.push({ label: 'Name exact', kind: 'match' });
      } else if (last && c.lastName.toLowerCase() === last) {
        nameScore = first && c.firstName.toLowerCase().startsWith(first.slice(0, 1)) ? 0.72 : 0.6;
        reasons.push({ label: 'Name partial', kind: 'partial' });
      } else if (first.length >= 3 && c.firstName.toLowerCase() === first) {
        nameScore = 0.5;
        reasons.push({ label: 'First name only', kind: 'partial' });
      }

      let contactScore = 0;
      if (typedPhone.length >= 7) {
        if (phoneKey(c.phone) === typedPhone) {
          contactScore = 0.9;
          reasons.push({ label: 'Phone exact', kind: 'match' });
        } else if (nameScore > 0) {
          reasons.push({ label: 'Phone differs', kind: 'differs' });
        }
      }
      if (typedEmail.includes('@') && c.email && c.email.toLowerCase() === typedEmail) {
        contactScore = Math.max(contactScore, 0.9);
        reasons.push({ label: 'Email exact', kind: 'match' });
      }

      let score = Math.max(nameScore, contactScore);
      // Name and a contact channel agreeing is much stronger than either alone.
      if (nameScore >= 0.72 && contactScore > 0) score = Math.min(0.98, score + 0.08);
      return { contact: c, score, reasons };
    })
    .filter((m) => m.score >= SHOW_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_MATCHES);
}

/** Matches strong enough to gate save that the user has not yet reviewed. */
export function unresolvedMatches(matches: PossibleMatch[], reviewed: ReadonlySet<ID>): PossibleMatch[] {
  return matches.filter((m) => m.score >= UNRESOLVED_THRESHOLD && !reviewed.has(m.contact.id));
}

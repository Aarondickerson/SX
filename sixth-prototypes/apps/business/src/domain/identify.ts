import type { Customer, Inquiry } from '../data/types';

export interface MatchReason {
  label: string;
  tone: 'good' | 'warn' | 'neutral';
}

export interface PossibleMatch {
  customer: Customer;
  /** 0–1. Advisory only; identification never writes or blocks. */
  score: number;
  reasons: MatchReason[];
  /** Every name word is the same, so creating a new person needs a check even without a phone or email match. */
  exactName: boolean;
}

const digits = (s?: string) => (s ?? '').replace(/\D/g, '');
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);

/**
 * Possible-match identification (D04 §2, ported from the repo's identify.ts):
 * phone and email exact matches are strong, name overlap is partial. The
 * result is advice for a person to act on; nothing is linked automatically.
 */
export function identify(inquiry: Pick<Inquiry, 'name' | 'phone' | 'email'>, people: Customer[]): PossibleMatch[] {
  const phone = digits(inquiry.phone);
  const email = inquiry.email?.trim().toLowerCase();
  const nameWords = words(inquiry.name);
  const out: PossibleMatch[] = [];
  for (const c of people) {
    const reasons: MatchReason[] = [];
    let score = 0;
    if (phone && digits(c.phone) === phone) {
      score += 0.6;
      reasons.push({ label: 'Phone matches exactly', tone: 'good' });
    } else if (phone && c.phone) reasons.push({ label: 'Phone differs', tone: 'neutral' });
    if (email && c.email?.toLowerCase() === email) {
      score += 0.3;
      reasons.push({ label: 'Email matches exactly', tone: 'good' });
    }
    const cw = words(c.name);
    const shared = nameWords.filter((w) => cw.includes(w));
    const exactName = nameWords.length >= 2 && [...nameWords].sort().join(' ') === [...cw].sort().join(' ');
    if (exactName) {
      score += 0.35;
      reasons.push({ label: 'Full name matches exactly', tone: 'good' });
    } else if (shared.length >= 2) {
      score += 0.35;
      reasons.push({ label: 'Full name matches', tone: 'good' });
    } else if (shared.length === 1) {
      score += 0.2;
      reasons.push({ label: `Name partly matches ("${shared[0]}")`, tone: 'warn' });
    }
    if (score >= 0.2) out.push({ customer: c, score: Math.min(score, 0.99), reasons, exactName });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** At or above this, saving as a new person needs an explicit "this is someone new". */
export const DUPLICATE_GATE = 0.75;

/** A strong match, or the exact same full name, holds "create new" until someone confirms it's a different person. */
export const needsConfirmation = (m: PossibleMatch) => m.score >= DUPLICATE_GATE || m.exactName;

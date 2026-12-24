import { describe, it, expect } from 'vitest';
import { hasIdentifyInput, identifyMatches, unresolvedMatches, UNRESOLVED_THRESHOLD } from './identify';
import type { Contact } from './types';

const base: Omit<Contact, 'id' | 'firstName' | 'lastName' | 'phone' | 'email'> = {
  locationId: 'loc1',
  type: 'patient',
  source: 'web_form',
  sourceProvenance: 'reported',
  consent: 'opted_in',
  stage: 'new',
  outcome: null,
  confidence: 0.5,
  createdAt: '2026-01-01T00:00:00Z',
  lastActivityAt: '2026-01-01T00:00:00Z',
};
const jordan: Contact = { ...base, id: 'c1', firstName: 'Jordan', lastName: 'Rivera', phone: '(555) 010-0100', email: 'jordan@example.com' };
const jamie: Contact = { ...base, id: 'c2', firstName: 'Jamie', lastName: 'Rivera', phone: '(555) 010-0200', email: 'jamie@example.com' };
const archived: Contact = { ...base, id: 'c3', firstName: 'Jordan', lastName: 'Rivera', phone: '(555) 010-0100', email: '', archived: true };
const all = [jordan, jamie, archived];
const q = (p: Partial<{ firstName: string; lastName: string; phone: string; email: string }>) => ({
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  ...p,
});

describe('identifyMatches', () => {
  it('returns nothing until there is enough input', () => {
    expect(hasIdentifyInput(q({ firstName: 'Jo' }))).toBe(false);
    expect(identifyMatches(q({ firstName: 'Jo' }), all)).toEqual([]);
  });

  it('ranks name + phone agreement highest and explains why', () => {
    const [top, second] = identifyMatches(q({ firstName: 'Jordan', lastName: 'Rivera', phone: '555-010-0100' }), all);
    expect(top.contact.id).toBe('c1');
    expect(top.score).toBeGreaterThanOrEqual(UNRESOLVED_THRESHOLD);
    expect(top.reasons.map((r) => r.label)).toEqual(['Name exact', 'Phone exact']);
    expect(second.contact.id).toBe('c2');
    expect(second.reasons).toContainEqual({ label: 'Phone differs', kind: 'differs' });
  });

  it('matches on phone alone regardless of formatting', () => {
    const [m] = identifyMatches(q({ phone: '+1 555 010 0200' }), all);
    expect(m.contact.id).toBe('c2');
    expect(m.reasons).toEqual([{ label: 'Phone exact', kind: 'match' }]);
  });

  it('never surfaces archived records', () => {
    const ids = identifyMatches(q({ firstName: 'Jordan', lastName: 'Rivera' }), all).map((m) => m.contact.id);
    expect(ids).not.toContain('c3');
  });

  it('does not mutate the contacts it reads', () => {
    const snapshot = JSON.stringify(all);
    identifyMatches(q({ firstName: 'Jordan', lastName: 'Rivera', phone: '5550100100' }), all);
    expect(JSON.stringify(all)).toBe(snapshot);
  });
});

describe('unresolvedMatches', () => {
  it('gates only strong matches the user has not reviewed', () => {
    const matches = identifyMatches(q({ firstName: 'Jordan', lastName: 'Rivera', phone: '555-010-0100' }), all);
    expect(unresolvedMatches(matches, new Set()).map((m) => m.contact.id)).toEqual(['c1']);
    expect(unresolvedMatches(matches, new Set(['c1']))).toEqual([]);
  });
});

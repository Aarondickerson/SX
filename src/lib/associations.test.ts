import { beforeEach, describe, expect, it } from 'vitest';
import { storeApi } from './store';
import { associateContacts, createInquiry, unlinkAssociation } from './actions';

/** Local-demo association (SIXTH-642): reversible, both records kept, never a merge. */
describe('local association', () => {
  beforeEach(() => storeApi.reset());

  const newInquiry = () =>
    createInquiry({
      locationId: 'creekside',
      firstName: 'Jamie',
      lastName: 'Lee',
      phone: '555-204-1180',
      email: '',
      source: 'phone',
      consent: 'unknown',
    });

  it('links without touching either contact, and re-linking a live pair is a no-op', () => {
    const inquiry = newInquiry();
    const before = JSON.stringify(storeApi.snapshot().contacts);
    const a = associateContacts(inquiry.id, 'c_jamie', 'u1');
    expect(associateContacts(inquiry.id, 'c_jamie', 'u1').id).toBe(a.id);
    const db = storeApi.snapshot();
    expect(JSON.stringify(db.contacts)).toBe(before);
    expect(db.associations.filter((x) => !x.unlinkedAt)).toHaveLength(1);
    expect(db.activities.filter((x) => x.kind === 'association').map((x) => x.contactId).sort()).toEqual(
      [inquiry.id, 'c_jamie'].sort(),
    );
  });

  it('unlinks idempotently and keeps the removed link for history', () => {
    const inquiry = newInquiry();
    const a = associateContacts(inquiry.id, 'c_jamie');
    unlinkAssociation(a.id);
    unlinkAssociation(a.id);
    const db = storeApi.snapshot();
    expect(db.associations.find((x) => x.id === a.id)?.unlinkedAt).toBeTruthy();
    expect(db.activities.filter((x) => x.summary === 'Link removed')).toHaveLength(2);
    expect(db.contacts.some((c) => c.id === inquiry.id)).toBe(true);
    expect(db.contacts.some((c) => c.id === 'c_jamie')).toBe(true);
  });
});

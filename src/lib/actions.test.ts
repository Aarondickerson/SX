import { describe, it, expect, beforeEach } from 'vitest';
import { storeApi } from './store';
import { moveStage, createInquiry } from './actions';
import type { Contact } from './types';

/**
 * Covers the no-backend portion of the inquiry-intake / acquisition-pipeline
 * specs against the swappable store seam: stage history records actor + time,
 * booked/attended are never inferred from a move, and intake never opts a
 * lead in on unknown consent.
 */

function makeContact(over: Partial<Contact> = {}): Contact {
  const now = new Date().toISOString();
  return {
    id: 'c_test',
    locationId: 'creekside',
    type: 'inquiry',
    firstName: 'Test',
    lastName: 'Lead',
    phone: '555-0100',
    email: 'test@example.com',
    source: 'web_form',
    sourceProvenance: 'reported',
    serviceInterest: 'Cleaning',
    consent: 'unknown',
    stage: 'new',
    outcome: null,
    confidence: 0.4,
    createdAt: now,
    lastActivityAt: now,
    statusNote: 'New',
    ...over,
  };
}

beforeEach(() => {
  storeApi.reset();
});

describe('moveStage', () => {
  it('records stage history with actor, from→to, and does not infer outcome', () => {
    const c = makeContact();
    storeApi.upsertContact(c);

    moveStage(c, 'contacted', 'u_actor');

    const db = storeApi.snapshot();
    const moved = db.contacts.find((x) => x.id === c.id)!;
    expect(moved.stage).toBe('contacted');
    // Booked/attended are never inferred from a pipeline move.
    expect(moved.outcome).toBeNull();

    const act = db.activities.find(
      (a) => a.contactId === c.id && a.kind === 'stage_change',
    )!;
    expect(act).toBeTruthy();
    expect(act.actorId).toBe('u_actor');
    expect(act.createdAt).toBeTruthy();
    expect(act.detail).toContain('New inquiry');
    expect(act.detail).toContain('Contacted');
  });

  it('is a no-op when the target stage equals the current stage', () => {
    const c = makeContact({ stage: 'contacted' });
    storeApi.upsertContact(c);
    const before = storeApi.snapshot().activities.length;

    moveStage(c, 'contacted', 'u_actor');

    expect(storeApi.snapshot().activities.length).toBe(before);
  });
});

describe('createInquiry', () => {
  it('creates an inquiry (not a confirmed patient) and logs a created activity', () => {
    const created = createInquiry({
      locationId: 'creekside',
      firstName: 'Ada',
      lastName: 'Byron',
      phone: '555-0199',
      email: 'ada@example.com',
      source: 'web_form',
      consent: 'opted_in',
    });

    expect(created.type).toBe('inquiry');
    expect(created.stage).toBe('new');

    const db = storeApi.snapshot();
    expect(db.contacts.some((x) => x.id === created.id)).toBe(true);
    expect(
      db.activities.some((a) => a.contactId === created.id && a.kind === 'created'),
    ).toBe(true);
  });

  it('never opts a lead in when consent is unknown, and marks unknown source provenance', () => {
    const created = createInquiry({
      locationId: 'creekside',
      firstName: 'No',
      lastName: 'Consent',
      phone: '555-0000',
      email: 'noc@example.com',
      source: 'unknown',
      consent: 'unknown',
    });

    expect(created.consent).toBe('unknown');
    expect(created.consent).not.toBe('opted_in');
    expect(created.sourceProvenance).toBe('unknown');
  });
});

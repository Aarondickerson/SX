import { describe, it, expect } from 'vitest';
import { toContact, toIntakeArgs } from './mappers';
import type { ContactWithPipelineRow } from './types';
import type { NewInquiryInput } from '../actions';

const row = (over: Partial<ContactWithPipelineRow> = {}): ContactWithPipelineRow => ({
  id: 'c1',
  workspace_id: 'w1',
  location_id: 'loc1',
  type: 'inquiry',
  first_name: 'Ada',
  last_name: 'Alpha',
  phone: '555-0001',
  email: null,
  source: 'web_form',
  source_provenance: 'reported',
  consent: 'opted_in',
  archived: false,
  created_by: 'u1',
  created_at: '2026-01-01T00:00:00.000Z',
  confidence: 0.55,
  stage_key: 'contacted',
  pipeline_entry_id: 'pe1',
  updated_at: '2026-01-02T00:00:00.000Z',
  ...over,
});

describe('toContact', () => {
  it('maps snake_case row to the domain Contact shape', () => {
    const c = toContact(row());
    expect(c).toMatchObject({
      id: 'c1',
      locationId: 'loc1',
      type: 'inquiry',
      firstName: 'Ada',
      lastName: 'Alpha',
      phone: '555-0001',
      email: '',
      source: 'web_form',
      sourceProvenance: 'reported',
      consent: 'opted_in',
      ownerId: 'u1',
      stage: 'contacted',
      confidence: 0.55,
    });
  });

  it('never infers an outcome from the stage', () => {
    expect(toContact(row({ stage_key: 'attended' })).outcome).toBeNull();
    expect(toContact(row({ stage_key: 'closed' })).outcome).toBeNull();
  });

  it('defaults stage to new and confidence to 0.4 when absent', () => {
    const c = toContact(row({ stage_key: null, confidence: null }));
    expect(c.stage).toBe('new');
    expect(c.confidence).toBe(0.4);
  });
});

describe('toIntakeArgs', () => {
  const input: NewInquiryInput = {
    locationId: 'loc1',
    firstName: '  Grace  ',
    lastName: '  Hopper ',
    phone: ' 555-2 ',
    email: '',
    source: 'referral',
    consent: 'unknown',
    serviceInterest: 'cleaning',
  };

  it('trims names and normalizes empty contact fields to null', () => {
    const args = toIntakeArgs(input, 'key-1');
    expect(args).toMatchObject({
      p_key: 'key-1',
      p_location: 'loc1',
      p_first: 'Grace',
      p_last: 'Hopper',
      p_phone: '555-2',
      p_email: null, // empty string -> null
      p_source: 'referral',
      p_consent: 'unknown',
      p_service: 'cleaning',
    });
  });

  it('passes the idempotency key straight through (exactly-once)', () => {
    expect(toIntakeArgs(input, 'abc').p_key).toBe('abc');
  });
});

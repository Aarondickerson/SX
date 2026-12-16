import { describe, it, expect } from 'vitest';
import { toContact, toIntakeArgs, toTask, toCreateTaskArgs, toAddNoteArgs } from './mappers';
import type { ContactWithPipelineRow, TaskBoardRow } from './types';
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
  pipeline_entry_version: 4,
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
      pipelineEntryVersion: 4,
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

const taskRow = (over: Partial<TaskBoardRow> = {}): TaskBoardRow => ({
  id: 't1',
  workspace_id: 'w1',
  location_id: 'loc1',
  contact_id: 'c1',
  title: 'Call Ada',
  kind: 'call',
  status: 'open',
  assignee_id: 'u1',
  due_at: '2026-02-01T00:00:00.000Z',
  created_at: '2026-01-01T00:00:00.000Z',
  completed_at: null,
  contact_first_name: 'Ada',
  contact_last_name: 'Alpha',
  ...over,
});

describe('toTask', () => {
  it('maps a task_board row to the domain Task shape', () => {
    expect(toTask(taskRow())).toMatchObject({
      id: 't1',
      contactId: 'c1',
      locationId: 'loc1',
      title: 'Call Ada',
      kind: 'call',
      status: 'open',
      assigneeId: 'u1',
      dueAt: '2026-02-01T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('normalizes null due/completed/contact to the domain defaults', () => {
    const t = toTask(taskRow({ due_at: null, completed_at: null, contact_id: null, assignee_id: null }));
    expect(t.dueAt).toBe('');
    expect(t.completedAt).toBeUndefined();
    expect(t.contactId).toBe('');
    expect(t.assigneeId).toBeUndefined();
  });
});

describe('toCreateTaskArgs', () => {
  it('trims the title, defaults kind to followup, and carries the key', () => {
    const args = toCreateTaskArgs({ contactId: 'c1', title: '  Follow up  ' }, 'key-9');
    expect(args).toEqual({
      p_key: 'key-9',
      p_contact: 'c1',
      p_title: 'Follow up',
      p_kind: 'followup',
      p_due: null,
    });
  });

  it('passes an explicit kind and due date through', () => {
    const args = toCreateTaskArgs(
      { contactId: 'c1', title: 'x', kind: 'call', dueAt: '2026-03-01T00:00:00.000Z' },
      'k',
    );
    expect(args.p_kind).toBe('call');
    expect(args.p_due).toBe('2026-03-01T00:00:00.000Z');
  });
});

describe('toAddNoteArgs', () => {
  it('trims the body and carries the idempotency key', () => {
    const args = toAddNoteArgs({ contactId: 'c1', body: '  Called back  ' }, 'key-7');
    expect(args).toEqual({ p_key: 'key-7', p_contact: 'c1', p_body: 'Called back' });
  });
});

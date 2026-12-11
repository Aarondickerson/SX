import { storeApi } from './store';
import { STAGE_LABEL } from './config';
import type {
  Contact,
  ConsentStatus,
  ID,
  LeadSource,
  PipelineStageKey,
  Task,
  TaskKind,
} from './types';

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;
const nowIso = () => new Date().toISOString();

export interface NewInquiryInput {
  locationId: ID;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  source: LeadSource;
  serviceInterest?: string;
  consent: ConsentStatus;
  ownerId?: ID;
}

export function createInquiry(input: NewInquiryInput): Contact {
  const contact: Contact = {
    id: uid('c'),
    locationId: input.locationId,
    type: 'inquiry',
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    source: input.source,
    sourceProvenance: input.source === 'unknown' ? 'unknown' : 'reported',
    serviceInterest: input.serviceInterest,
    consent: input.consent,
    ownerId: input.ownerId,
    stage: 'new',
    outcome: null,
    confidence: 0.4,
    createdAt: nowIso(),
    lastActivityAt: nowIso(),
    statusNote: 'New · unassigned',
  };
  storeApi.upsertContact(contact);
  storeApi.addActivity({
    id: uid('a'),
    contactId: contact.id,
    kind: 'created',
    actorId: input.ownerId,
    summary: 'Inquiry created',
    detail: input.serviceInterest,
    createdAt: nowIso(),
    provenance: 'reported',
  });
  return contact;
}

export function moveStage(contact: Contact, to: PipelineStageKey, actorId?: ID) {
  if (contact.stage === to) return;
  const from = contact.stage;
  storeApi.patchContact(contact.id, { stage: to, lastActivityAt: nowIso() });
  storeApi.addActivity({
    id: uid('a'),
    contactId: contact.id,
    kind: 'stage_change',
    actorId,
    summary: `Stage changed to ${STAGE_LABEL[to]}`,
    detail: `${STAGE_LABEL[from]} → ${STAGE_LABEL[to]}`,
    createdAt: nowIso(),
  });
}

export function toggleTask(task: Task, actorId?: ID) {
  const done = task.status === 'open';
  storeApi.patchTask(task.id, {
    status: done ? 'done' : 'open',
    completedAt: done ? nowIso() : undefined,
  });
  storeApi.addActivity({
    id: uid('a'),
    contactId: task.contactId,
    kind: done ? 'task_completed' : 'task_created',
    actorId,
    summary: done ? `Task completed: ${task.title}` : `Task reopened: ${task.title}`,
    createdAt: nowIso(),
  });
}

export function createTask(input: {
  contactId: ID;
  locationId: ID;
  title: string;
  kind: TaskKind;
  dueAt: string;
  assigneeId?: ID;
}): Task {
  const task: Task = {
    id: uid('t'),
    status: 'open',
    createdAt: nowIso(),
    ...input,
  };
  storeApi.upsertTask(task);
  storeApi.addActivity({
    id: uid('a'),
    contactId: input.contactId,
    kind: 'task_created',
    actorId: input.assigneeId,
    summary: `Task created: ${input.title}`,
    createdAt: nowIso(),
  });
  return task;
}

export function addNote(contactId: ID, authorId: ID, body: string) {
  storeApi.addNote({ id: uid('n'), contactId, authorId, body, createdAt: nowIso() });
  storeApi.patchContact(contactId, { lastActivityAt: nowIso() });
  storeApi.addActivity({
    id: uid('a'),
    contactId,
    kind: 'note',
    actorId: authorId,
    summary: 'Note added',
    detail: body.slice(0, 80),
    createdAt: nowIso(),
  });
}

export function assignOwner(contactId: ID, ownerId: ID) {
  storeApi.patchContact(contactId, { ownerId, lastActivityAt: nowIso() });
}

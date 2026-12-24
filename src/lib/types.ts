/**
 * WFD Connect domain model.
 *
 * Mirrors the entities in WFD-PRD-001 (contacts, inquiries, pipelines, stages,
 * tasks, notes, activities, appointments, consent_events, external mappings).
 * Typed as the canonical operational shapes the UI and the (future) SX API share.
 */

export type ID = string;
export type ISODate = string;

export type RoleKey =
  | 'front_office'
  | 'office_manager'
  | 'leadership'
  | 'clinician'
  | 'marketing'
  | 'workspace_admin'
  | 'sx_support';

/**
 * Fine-grained action capabilities, enforced *in addition to* module access.
 * Module access (`modules`) governs whether a destination is visible; a
 * capability governs whether a privileged action inside it is permitted.
 * Server authorization remains the source of truth — these only shape the UI.
 */
export type Capability =
  | 'service.submit' // raise a service request
  | 'service.track' // view/track requests relevant to the user
  | 'service.authorize' // authorize a paid service / managed-service engagement
  | 'finance.approve' // approve financials (refunds, write-offs, payouts)
  | 'ad_spend.authorize' // authorize advertising / campaign spend
  | 'subscription.manage'; // manage the workspace subscription / plan

export interface Role {
  key: RoleKey;
  label: string;
  /** Module keys this role may see. '*' = all. */
  modules: ModuleKey[] | '*';
  /** Privileged action capabilities this role holds. '*' = all. */
  capabilities?: Capability[] | '*';
  /** True if this role can access all locations (leadership). */
  allLocations?: boolean;
}

export type ModuleKey =
  | 'home'
  | 'patients'
  | 'tasks'
  | 'schedule'
  | 'inbox'
  | 'smile'
  | 'growth'
  | 'performance'
  | 'insurance'
  | 'services'
  | 'settings'
  | 'billing'
  | 'support';

export interface Location {
  id: ID;
  name: string;
  short: string;
  address: string;
  timezone: string;
}

export interface User {
  id: ID;
  name: string;
  initials: string;
  email: string;
  title: string;
  role: RoleKey;
  /** Location ids this user may access. */
  locationIds: ID[];
}

/** Source of a record value — supports "reported vs verified vs unknown". */
export type Provenance = 'verified' | 'reported' | 'unknown';

export type ContactType = 'inquiry' | 'patient';

export type ConsentStatus = 'opted_in' | 'opted_out' | 'unknown';

export type LeadSource =
  | 'web_form'
  | 'phone'
  | 'referral'
  | 'walk_in'
  | 'google_ads'
  | 'meta_ads'
  | 'import'
  | 'unknown';

export type PipelineStageKey =
  | 'new'
  | 'attempted'
  | 'contacted'
  | 'consult_booked'
  | 'attended'
  | 'treatment_decision'
  | 'closed';

export type Outcome = 'won' | 'closed_lost' | 'declined' | 'canceled_no_show' | null;

export interface Contact {
  id: ID;
  locationId: ID;
  type: ContactType;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  /** Eaglesoft external id if this contact reconciles to a clinical patient. */
  eaglesoftId?: string;
  dob?: string;
  insurance?: string;
  source: LeadSource;
  sourceProvenance: Provenance;
  serviceInterest?: string;
  consent: ConsentStatus;
  ownerId?: ID;
  stage: PipelineStageKey;
  outcome: Outcome;
  /**
   * Server pipeline-entry id for this contact's current opportunity, when the
   * contact comes from the Supabase backend. Used by the server `move_stage`
   * RPC. Undefined in the local demo store (which moves stage on the contact).
   */
  pipelineEntryId?: ID;
  /**
   * Version of the server pipeline-entry row when this contact was read. Passed
   * back to `move_stage` as the expected version for optimistic concurrency, so
   * a concurrent move is detected instead of silently overwritten. Undefined in
   * the local demo store.
   */
  pipelineEntryVersion?: number;
  /** 0..1 AI match/quality confidence. */
  confidence: number;
  createdAt: ISODate;
  lastActivityAt: ISODate;
  /** Freshness of the last upstream (Eaglesoft) sync for this record. */
  syncedAt?: ISODate;
  archived?: boolean;
  statusNote?: string;
}

export type TaskStatus = 'open' | 'done';
export type TaskKind = 'call' | 'message' | 'confirm' | 'followup' | 'review';

export interface Task {
  id: ID;
  contactId: ID;
  locationId: ID;
  title: string;
  kind: TaskKind;
  dueAt: ISODate;
  status: TaskStatus;
  assigneeId?: ID;
  createdAt: ISODate;
  completedAt?: ISODate;
}

export interface Note {
  id: ID;
  contactId: ID;
  authorId: ID;
  body: string;
  createdAt: ISODate;
}

export type ActivityKind =
  | 'created'
  | 'stage_change'
  | 'task_created'
  | 'task_completed'
  | 'note'
  | 'call'
  | 'message'
  | 'appointment'
  | 'sync'
  | 'merge'
  | 'association';

export interface Activity {
  id: ID;
  contactId: ID;
  kind: ActivityKind;
  actorId?: ID;
  summary: string;
  detail?: string;
  createdAt: ISODate;
  provenance?: Provenance;
}

/**
 * A reversible link from a new inquiry to an existing person (SIXTH-642).
 * Both contact records are kept as they are; this is never a merge.
 */
export interface Association {
  id: ID;
  inquiryId: ID;
  personId: ID;
  createdAt: ISODate;
  createdBy?: ID;
  /** Set when the link is removed; removed links are kept for history. */
  unlinkedAt?: ISODate;
}

export type AppointmentStatus = 'confirmed' | 'pending' | 'completed' | 'canceled' | 'no_show';

export interface Appointment {
  id: ID;
  contactId: ID;
  locationId: ID;
  title: string;
  provider: string;
  startAt: ISODate;
  status: AppointmentStatus;
  /** Appointments are authoritative only when reconciled to Eaglesoft. */
  source: 'eaglesoft' | 'request';
  syncedAt?: ISODate;
}

export type CampaignChannel = 'sms' | 'email' | 'google_ads' | 'meta_ads';
export type CampaignStatus = 'draft' | 'scheduled' | 'running' | 'completed' | 'paused';

export interface Campaign {
  id: ID;
  locationId: ID | 'all';
  name: string;
  channel: CampaignChannel;
  status: CampaignStatus;
  audience: string;
  sent?: number;
  delivered?: number;
  replies?: number;
  spend?: number;
  impressions?: number;
  clicks?: number;
  leads?: number;
  startAt: ISODate;
}

export interface Session {
  userId: ID;
  locationId: ID | 'all' | null;
  authedAt: ISODate;
  mfaVerified: boolean;
}

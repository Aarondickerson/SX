import type { AppNotification } from '@px/shared-capabilities';

export type HouseholdRole = 'owner' | 'adult' | 'child';

export interface Member {
  id: string;
  name: string;
  role: HouseholdRole;
  status: 'active' | 'invited';
  /** Direct invitations only (P02-D04); nothing is ever sent from the prototype. */
  invitedVia?: 'email' | 'phone';
  contact?: string;
  invitedAt?: string;
  /** Child accounts are simulated in PX-01; no real minor accounts exist. */
  simulated?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type FontChoice = 'geist' | 'humanist' | 'serif' | 'mono';
export type AiTone = 'calm' | 'direct' | 'warm';

/** Personal brand kit (P04-D03, P05-D05). Status colours and the Sixth dot are never part of a kit. */
export interface BrandKit {
  presetId: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  heading: FontChoice;
  body: FontChoice;
  tone: AiTone;
}

/** Foundation library entries (P02-D03, scope baseline). */
export type CapabilityKey =
  | 'tasks'
  | 'events'
  | 'reminders'
  | 'goals'
  | 'routines'
  | 'habits'
  | 'journal'
  | 'notes'
  | 'spending'
  | 'bills'
  | 'follows'
  | 'assignments'
  | 'collections'
  | 'attachments';

export type ViewKind = 'list' | 'board' | 'calendar' | 'agenda' | 'widget';
export type HubTemplate = 'running' | 'household' | 'journal' | 'money' | 'school' | 'going_out' | 'custom';

export interface HubStyle {
  /** Concept C: expressive Hub identity inside the governed shell. */
  tint: string;
  cover: 'none' | 'lines' | 'dots' | 'arc';
  icon: string;
}

export interface Hub {
  id: string;
  name: string;
  template: HubTemplate;
  capabilities: CapabilityKey[];
  view: ViewKind;
  /** Household Hubs are shared with `memberIds`; personal Hubs stay with their owner. */
  context: 'personal' | 'household';
  ownerId: string;
  memberIds: string[];
  createdBy: 'user' | 'sixth' | 'onboarding';
  style: HubStyle;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export type RecordType = 'task' | 'event' | 'reminder' | 'goal' | 'milestone' | 'routine' | 'habit' | 'journal' | 'note' | 'expense' | 'bill' | 'collection';
export type Recurrence = 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly';

export interface CollectionEntry {
  id: string;
  text: string;
  done?: boolean;
}

/** File kept on a record. Stored in this browser only (simulated storage); large files keep their name and size only. */
export interface Attachment {
  id: string;
  name: string;
  size: number;
  type: string;
  addedAt: string;
  addedBy: string;
  /** Small images only, as a data URL. */
  preview?: string;
}

/** A simulated child's change to someone else's record, held until an adult approves it (P03-D06). */
export interface PendingEdit {
  by: string;
  at: string;
  changes: Partial<Omit<LifeRecord, 'id' | 'pendingEdit'>>;
}

/** One foundational record; every View renders the same records (P05-D04). */
export interface LifeRecord {
  id: string;
  hubId: string;
  type: RecordType;
  title: string;
  notes?: string;
  date?: string;
  allDay?: boolean;
  done?: boolean;
  stage?: 'todo' | 'doing' | 'done';
  amount?: number;
  category?: string;
  recurrence?: Recurrence;
  /** Bills: remind this many days before `date`. */
  remindDaysBefore?: number;
  /** Goals: 0–100. Milestones point at their goal with `parentId`. */
  progress?: number;
  parentId?: string;
  assigneeId?: string;
  ownerId: string;
  /** Private records stay with their owner, even inside a shared Hub (P02-D04, P06-D03). */
  private?: boolean;
  sharedWith: string[];
  /** Child-created shared items wait for an adult (simulated guardian control). */
  pendingApproval?: boolean;
  pendingEdit?: PendingEdit;
  /** Collections: a grouped list such as a packing or reading list. */
  entries?: CollectionEntry[];
  attachments?: Attachment[];
  source: 'manual' | 'sixth' | 'import_simulated' | 'follow' | 'onboarding';
  sourceLabel?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Follow {
  id: string;
  topic: string;
  kind: 'films' | 'music' | 'races' | 'custom';
  /** Official sources only, disclosed (P07-D06). */
  sources: string[];
  radiusMiles?: number;
  status: 'active' | 'paused';
  ownerId: string;
  dismissed: string[];
  added: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Memory {
  id: string;
  text: string;
  scope: 'personal' | 'household';
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UsageRow {
  id: string;
  at: string;
  label: string;
  units: number;
  /** Cents, illustrative. */
  cost: number;
  paidFrom: 'allowance' | 'membership' | 'prepaid' | 'payg';
}

export interface Plan {
  tier: 'free' | 'trial' | 'member';
  trialEndsAt?: string;
  /** Complimentary intelligence allowance (P07-D02): capped units for up to 30 days. */
  introUnits: number;
  introEndsAt: string;
  /** Start of the current membership or trial period; membership units count from here. */
  periodStartedAt?: string;
  prepaidCents: number;
  paymentAuthorized: boolean;
  payg: boolean;
  monthlyLimitCents: number | null;
  alertAt: number;
  /** The one usage ledger: the meter, pay-as-you-go spend and history are all derived from it. */
  usage: UsageRow[];
}

export interface OnboardingState {
  status: 'not_started' | 'in_progress' | 'done';
  step: number;
  startedAt?: string;
  finishedAt?: string;
  intents: string[];
  note: string;
  /** Proposed Hubs as the user edited them, so a reload keeps renames, removals and additions. */
  proposals?: ProposedHub[];
}

export interface ProposedHub {
  key: string;
  template: HubTemplate;
  name: string;
  capabilities: CapabilityKey[];
  context: Hub['context'];
  include: boolean;
  why: string;
}

export interface Prefs {
  attention: 'quiet' | 'balanced' | 'proactive';
  /** Journal entries are never read by Sixth unless allowed (P03-D03). */
  sixthReadsJournal: boolean;
}

export interface ConceptPrefs {
  /** Concept A: which generated layout is showing. */
  aLayout: number;
  /** Concept B: command-customized order and hidden sections. */
  bOrder: string[];
  bHidden: string[];
  bLog: string[];
}

export interface PersonalState {
  account: { status: 'none' | 'created'; name: string; email: string; createdAt?: string };
  onboarding: OnboardingState;
  /** Acting member (prototype switch to check sharing boundaries). */
  actingId: string;
  /** Each person's own brand kit and preferences (independent accounts, P02-D04). */
  brandKits: Record<string, BrandKit>;
  prefsBy: Record<string, Prefs>;
  /** Prototype simulation switches, kept across reloads. */
  sim: { outage: boolean; offline: string[] };
  members: Member[];
  hubs: Hub[];
  records: LifeRecord[];
  follows: Follow[];
  memories: Memory[];
  plan: Plan;
  notifications: AppNotification[];
  concepts: ConceptPrefs;
}

import type { AppNotification } from '@px/shared-capabilities';

export type AccentPreset = 'sixth' | 'teal' | 'plum' | 'forest' | 'custom';

/** Tenant identity. White-label by default: the workspace shows this, not Sixth. */
export interface BrandConfig {
  name: string;
  short: string;
  location: string;
  accentPreset: AccentPreset;
  /** Light-theme accent for the custom preset; the dark variant is derived and checked. */
  customAccent?: string;
}

export type OptionalModule = 'schedule' | 'activity' | 'reports';
export type DefaultDue = 'today_4pm' | 'tomorrow_9am' | 'in_2_days' | 'next_week';

/** Everything the guided configuration controls. Edited as a draft, previewed, then committed. */
export interface WorkspaceConfig {
  brand: BrandConfig;
  /** Industry terminology pack (WFD dental relabels customers as patients). */
  terms: { pack: 'dental' | 'core'; customer: string; customers: string };
  modules: Record<OptionalModule, boolean>;
  sixth: { enabled: boolean; capabilities: Record<string, boolean> };
  preferences: {
    defaultDue: DefaultDue;
    todaySchedule: boolean;
    todayInquiries: boolean;
    notifyOverdue: boolean;
  };
}

export interface ConfigVersion {
  version: number;
  at: string;
  by: string;
  changes: string[];
  config: WorkspaceConfig;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  status: 'new' | 'active' | 'inactive';
  tags: string[];
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type InquirySource = 'web_form' | 'phone' | 'referral' | 'walk_in';

export interface Inquiry {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  source: InquirySource;
  reason: string;
  receivedAt: string;
  status: 'new' | 'linked' | 'closed';
  customerId?: string;
  /** How the person was resolved: associated with an existing record, or a new record created. */
  resolution?: 'associated' | 'created';
  resolvedBy?: string;
  resolvedAt?: string;
  closedReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Task {
  id: string;
  title: string;
  kind: 'follow_up' | 'call' | 'confirm' | 'admin';
  customerId?: string;
  inquiryId?: string;
  due: string;
  done: boolean;
  completedAt?: string;
  owner: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Appointment {
  id: string;
  /** Internal staff meetings have no customer. */
  customerId?: string;
  kind: 'visit' | 'internal';
  title: string;
  start: string;
  end: string;
  /** A request is never shown as booked until the practice system confirms it. */
  status: 'requested' | 'confirmed' | 'unconfirmed' | 'cancelled';
  /** Visits live in the practice management system, which is simulated in PX-01. */
  source: 'pms_simulated' | 'sixth';
  createdAt?: string;
  updatedAt?: string;
}

export type ActivityKind = 'inquiry' | 'customer' | 'task' | 'schedule' | 'note' | 'config' | 'sixth';

export interface Activity {
  id: string;
  at: string;
  actor: string;
  kind: ActivityKind;
  customerId?: string;
  text: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BusinessState {
  config: WorkspaceConfig;
  /** Uncommitted configuration edits; null when nothing is pending. */
  draft: WorkspaceConfig | null;
  /** When true the app renders the draft (nothing is saved until commit). */
  previewing: boolean;
  versions: ConfigVersion[];
  customers: Customer[];
  inquiries: Inquiry[];
  tasks: Task[];
  appointments: Appointment[];
  activity: Activity[];
  notifications: AppNotification[];
  /** Ids of derived notifications (such as the overdue notice) the viewer has read. */
  derivedRead?: string[];
  roleKey: string;
}

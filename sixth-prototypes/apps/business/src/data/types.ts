import type { AppNotification } from '@px/shared-capabilities';

export interface Workspace {
  name: string;
  short: string;
  industry: 'dental';
  /** Tenant accent override (white-label); null = Sixth default. */
  accent: string | null;
  /** Terminology map from the industry pack, e.g. customer → patient. */
  terms: { customer: string; customers: string };
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  status: 'new' | 'active' | 'inactive';
  tags: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Inquiry {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  source: 'web_form' | 'phone' | 'referral' | 'walk_in';
  reason: string;
  receivedAt: string;
  status: 'new' | 'reviewing' | 'linked' | 'closed';
  customerId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Task {
  id: string;
  title: string;
  kind: 'follow_up' | 'call' | 'confirm' | 'admin';
  customerId?: string;
  due: string;
  done: boolean;
  owner: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Appointment {
  id: string;
  customerId: string;
  title: string;
  start: string;
  end: string;
  status: 'requested' | 'confirmed' | 'unconfirmed';
  /** Appointments read from the practice management system are simulated in PX-01. */
  source: 'pms_simulated' | 'sixth';
  createdAt?: string;
  updatedAt?: string;
}

export interface Activity {
  id: string;
  at: string;
  actor: string;
  customerId?: string;
  text: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BusinessState {
  workspace: Workspace;
  customers: Customer[];
  inquiries: Inquiry[];
  tasks: Task[];
  appointments: Appointment[];
  activity: Activity[];
  notifications: AppNotification[];
  roleKey: string;
}

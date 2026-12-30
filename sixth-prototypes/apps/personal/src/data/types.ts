import type { AppNotification } from '@px/shared-capabilities';

export type HouseholdRole = 'owner' | 'adult' | 'child';

export interface Member {
  id: string;
  name: string;
  role: HouseholdRole;
  status: 'active' | 'invited';
  /** Child accounts are simulated in PX-01; no real minor accounts exist. */
  simulated?: boolean;
}

export interface BrandKit {
  name: string;
  accent: string;
  /** Heading font choice from a governed list. */
  heading: 'Geist' | 'IBM Plex Sans';
  tone: 'calm' | 'direct' | 'warm';
}

export type HubKind = 'running' | 'household' | 'journal' | 'money';
export type ViewKind = 'list' | 'board' | 'calendar' | 'agenda' | 'widget';

export interface Hub {
  id: string;
  name: string;
  kind: HubKind;
  view: ViewKind;
  createdAt?: string;
  updatedAt?: string;
}

export type RecordType = 'task' | 'event' | 'reminder' | 'note' | 'expense' | 'goal';

/** One foundational record; every View renders the same records differently. */
export interface LifeRecord {
  id: string;
  hubId: string;
  type: RecordType;
  title: string;
  date?: string;
  done?: boolean;
  amount?: number;
  /** Board column for the Board view. */
  stage?: 'todo' | 'doing' | 'done';
  ownerId: string;
  /** Private records are visible to their owner only, even inside a shared Hub. */
  private?: boolean;
  sharedWith: string[];
  source?: 'manual' | 'sixth' | 'import_simulated';
  createdAt?: string;
  updatedAt?: string;
}

export interface Plan {
  tier: 'free' | 'trial' | 'member';
  /** Complimentary intelligence allowance, in usage units (illustrative). */
  introUnits: number;
  usedUnits: number;
  introEndsAt: string;
  prepaidBalance: number;
}

export interface PersonalState {
  profile: { id: string; name: string; onboarded: boolean; readiness: number };
  brandKit: BrandKit;
  members: Member[];
  hubs: Hub[];
  records: LifeRecord[];
  plan: Plan;
  notifications: AppNotification[];
}

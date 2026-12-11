import type {
  Location,
  ModuleKey,
  PipelineStageKey,
  Role,
  RoleKey,
  User,
} from './types';

export const WORKSPACE = {
  id: 'wfd',
  name: 'Woodlands Family Dental',
  product: 'WFD Connect',
  poweredBy: 'SX Core',
};

export const LOCATIONS: Location[] = [
  {
    id: 'creekside',
    name: 'Creekside',
    short: 'CRK',
    address: '2200 Creekside Dr, The Woodlands, TX',
    timezone: 'America/Chicago',
  },
  {
    id: 'research_forest',
    name: 'Research Forest',
    short: 'RF',
    address: '8000 Research Forest Dr, The Woodlands, TX',
    timezone: 'America/Chicago',
  },
  {
    id: 'west_university',
    name: 'West University',
    short: 'WU',
    address: '5100 Buffalo Spdwy, Houston, TX',
    timezone: 'America/Chicago',
  },
];

export const ROLES: Record<RoleKey, Role> = {
  front_office: {
    key: 'front_office',
    label: 'Front office',
    modules: ['home', 'patients', 'schedule', 'inbox', 'smile', 'support'],
  },
  office_manager: {
    key: 'office_manager',
    label: 'Office manager',
    modules: [
      'home',
      'patients',
      'schedule',
      'inbox',
      'smile',
      'growth',
      'performance',
      'settings',
      'support',
    ],
  },
  leadership: {
    key: 'leadership',
    label: 'Leadership',
    modules: '*',
    allLocations: true,
  },
  clinician: {
    key: 'clinician',
    label: 'Clinician / TC',
    modules: ['home', 'patients', 'schedule', 'smile'],
  },
  marketing: {
    key: 'marketing',
    label: 'Marketing / The Ward',
    modules: ['home', 'growth', 'performance'],
  },
  workspace_admin: {
    key: 'workspace_admin',
    label: 'Workspace admin',
    modules: '*',
    allLocations: true,
  },
  sx_support: {
    key: 'sx_support',
    label: 'SX support',
    modules: ['home', 'settings', 'support'],
  },
};

export interface NavItem {
  key: ModuleKey;
  label: string;
  path: string;
  /** Only render when the module is available/authorized. */
  gated?: boolean;
}

export const NAV: NavItem[] = [
  { key: 'home', label: 'Home', path: '/home' },
  { key: 'patients', label: 'Patients', path: '/patients' },
  { key: 'schedule', label: 'Schedule', path: '/schedule' },
  { key: 'inbox', label: 'Tasks & activity', path: '/inbox' },
  { key: 'smile', label: 'Smile Studio', path: '/smile' },
  { key: 'growth', label: 'Growth', path: '/growth' },
  { key: 'performance', label: 'Performance', path: '/performance' },
  { key: 'insurance', label: 'Insurance & Payments', path: '/insurance', gated: true },
];

export const SECONDARY_NAV: NavItem[] = [
  { key: 'settings', label: 'Settings', path: '/settings' },
  { key: 'billing', label: 'Usage & Billing', path: '/billing' },
  { key: 'support', label: 'Support', path: '/support' },
];

export const STAGES: { key: PipelineStageKey; label: string }[] = [
  { key: 'new', label: 'New inquiry' },
  { key: 'attempted', label: 'Attempted contact' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'consult_booked', label: 'Consultation booked' },
  { key: 'attended', label: 'Attended' },
  { key: 'treatment_decision', label: 'Treatment decision' },
  { key: 'closed', label: 'Closed' },
];

export const STAGE_LABEL: Record<PipelineStageKey, string> = STAGES.reduce(
  (acc, s) => ({ ...acc, [s.key]: s.label }),
  {} as Record<PipelineStageKey, string>,
);

/** The signed-in demo user. Switchable in Settings to demo role gating. */
export const USERS: User[] = [
  {
    id: 'u_aadi',
    name: 'Aadi Dickerson',
    initials: 'AD',
    email: 'aadi@woodlandsfamilydental.com',
    title: 'Front office · Admin',
    role: 'workspace_admin',
    locationIds: ['creekside', 'research_forest', 'west_university'],
  },
  {
    id: 'u_maria',
    name: 'Maria Santos',
    initials: 'MS',
    email: 'maria@woodlandsfamilydental.com',
    title: 'Front office',
    role: 'front_office',
    locationIds: ['creekside'],
  },
  {
    id: 'u_dev',
    name: 'Devon Clarke',
    initials: 'DC',
    email: 'devon@woodlandsfamilydental.com',
    title: 'Office manager',
    role: 'office_manager',
    locationIds: ['creekside', 'research_forest'],
  },
  {
    id: 'u_lead',
    name: 'Priya Nair',
    initials: 'PN',
    email: 'priya@woodlandsfamilydental.com',
    title: 'Leadership',
    role: 'leadership',
    locationIds: ['creekside', 'research_forest', 'west_university'],
  },
];

export const DEFAULT_USER_ID = 'u_aadi';

/** Insurance & Payments ships as a gated/unavailable module in P0. */
export const AVAILABLE_MODULES: Record<ModuleKey, boolean> = {
  home: true,
  patients: true,
  schedule: true,
  inbox: true,
  smile: true,
  growth: true,
  performance: true,
  insurance: false, // P2 — discovery only
  settings: true,
  billing: true,
  support: true,
};

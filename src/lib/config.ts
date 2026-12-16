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

/**
 * Role → module + capability matrix (SX-DESIGN-NAV-001 §6a, Aaron ruling
 * 2026-12-16). `modules` controls destination visibility (role-denied nodes are
 * hidden, never dimmed); `capabilities` gates privileged actions. Front-office
 * staff can raise and track Service requests, but financial approvals, ad spend,
 * paid-service authorization and subscription management are reserved for
 * explicitly authorized roles. Server authorization is authoritative; this only
 * shapes the UI (reflects, never grants).
 */
export const ROLES: Record<RoleKey, Role> = {
  front_office: {
    key: 'front_office',
    label: 'Front office',
    modules: ['home', 'patients', 'tasks', 'schedule', 'smile', 'services', 'support'],
    capabilities: ['service.submit', 'service.track'],
  },
  office_manager: {
    key: 'office_manager',
    label: 'Office manager',
    modules: [
      'home',
      'patients',
      'tasks',
      'schedule',
      'smile',
      'growth',
      'performance',
      'services',
      'settings',
      'support',
    ],
    capabilities: ['service.submit', 'service.track', 'service.authorize', 'ad_spend.authorize'],
  },
  leadership: {
    key: 'leadership',
    label: 'Leadership',
    modules: '*',
    capabilities: '*',
    allLocations: true,
  },
  clinician: {
    key: 'clinician',
    label: 'Clinician / TC',
    modules: ['home', 'patients', 'tasks', 'schedule', 'smile'],
    // No Services module → no service capabilities; no privileged finance/ad authority.
    capabilities: [],
  },
  marketing: {
    key: 'marketing',
    label: 'Marketing / The Ward',
    modules: ['home', 'growth', 'performance'],
    // Owns campaign spend, but has no Services module (cannot raise/track requests).
    capabilities: ['ad_spend.authorize'],
  },
  workspace_admin: {
    key: 'workspace_admin',
    label: 'Workspace admin',
    modules: '*',
    capabilities: '*',
    allLocations: true,
  },
  sx_support: {
    key: 'sx_support',
    label: 'SX support',
    modules: ['home', 'settings', 'support'],
    // Platform support surface only; no Services module, no privileged actions.
    capabilities: [],
  },
};

export interface NavItem {
  key: ModuleKey;
  label: string;
  path: string;
  /** Only render when the module is available/authorized. */
  gated?: boolean;
}

export interface NavGroup {
  /** Stable id for the primary domain. */
  key: string;
  /** Group eyebrow (expanded) / tooltip domain label (collapsed). */
  label: string;
  items: NavItem[];
}

/**
 * Two-level IA (SX-DESIGN-NAV-001 §2, approved): six icon-only primary domains
 * (Work, Operations, Growth & Marketing, Analytics, Services, Admin) each with a
 * text-based secondary navigation. Admin renders separately in the footer /
 * rail-above-user (see ADMIN_NAV). The contextual intelligence ("Sixth") is a
 * global launcher, never a nav tab (§3).
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'work',
    label: 'Work',
    items: [
      { key: 'home', label: 'Home', path: '/home' },
      { key: 'patients', label: 'Patients', path: '/patients' },
      { key: 'tasks', label: 'Tasks & activity', path: '/tasks' },
    ],
  },
  {
    key: 'operations',
    label: 'Operations',
    items: [
      { key: 'schedule', label: 'Schedule', path: '/schedule' },
      // Comms Inbox (U05/U06) is not yet available; it renders gated ("in
      // discovery"). The interim `/inbox` → `/tasks` redirect lives in App.
      { key: 'inbox', label: 'Inbox', path: '/inbox', gated: true },
      { key: 'insurance', label: 'Insurance & payments', path: '/insurance', gated: true },
    ],
  },
  {
    key: 'growth',
    label: 'Growth & marketing',
    items: [
      { key: 'growth', label: 'Growth', path: '/growth' },
      { key: 'smile', label: 'Smile Studio', path: '/smile' },
    ],
  },
  {
    key: 'analytics',
    label: 'Analytics',
    items: [{ key: 'performance', label: 'Performance', path: '/performance' }],
  },
  {
    key: 'services',
    label: 'Services',
    items: [
      { key: 'services', label: 'Service requests', path: '/services' },
      { key: 'support', label: 'Support', path: '/support' },
    ],
  },
];

/** Admin domain — rendered in the expanded footer and the collapsed rail (above the user). */
export const ADMIN_NAV: NavItem[] = [
  { key: 'settings', label: 'Settings', path: '/settings' },
  { key: 'billing', label: 'Usage & billing', path: '/billing' },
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
  // Added for the v1.2 internal alpha so every supported role is exercisable via
  // the demo role switcher (local mode). Synthetic identities only — no PHI.
  {
    id: 'u_clin',
    name: 'Dr. Alex Reyes',
    initials: 'AR',
    email: 'alex.reyes@woodlandsfamilydental.com',
    title: 'Clinician / TC',
    role: 'clinician',
    locationIds: ['creekside'],
  },
  {
    id: 'u_mkt',
    name: 'Sam Whitfield',
    initials: 'SW',
    email: 'sam.whitfield@woodlandsfamilydental.com',
    title: 'Marketing / The Ward',
    role: 'marketing',
    locationIds: ['creekside', 'research_forest'],
  },
  {
    id: 'u_sxs',
    name: 'Robin Vance',
    initials: 'RV',
    email: 'robin.vance@sx.support',
    title: 'SX support',
    role: 'sx_support',
    locationIds: ['creekside'],
  },
];

export const DEFAULT_USER_ID = 'u_aadi';

/** Insurance & Payments ships as a gated/unavailable module in P0. */
export const AVAILABLE_MODULES: Record<ModuleKey, boolean> = {
  home: true,
  patients: true,
  tasks: true,
  schedule: true,
  inbox: false, // comms Inbox (U05/U06) — in discovery; distinct from Tasks & activity
  smile: true,
  growth: true,
  performance: true,
  insurance: false, // P2 — discovery only
  services: true,
  settings: true,
  billing: true,
  support: true,
};

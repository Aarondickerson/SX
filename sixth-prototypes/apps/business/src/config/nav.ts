import type { IconName } from '@px/design-system';

/**
 * Two-level IA ported from the repo (SX-DESIGN-NAV-001 §2): icon-only primary
 * domains with written secondary navigation. Admin sits in the rail footer.
 * Sixth is a contextual panel, never a nav item (P05-D02).
 */

export type ModuleKey =
  | 'today'
  | 'customers'
  | 'inquiries'
  | 'tasks'
  | 'schedule'
  | 'activity'
  | 'campaigns'
  | 'reports'
  | 'services'
  | 'workspace'
  | 'configuration'
  | 'roles'
  | 'branding'
  | 'data';

export interface NavLeaf {
  module: ModuleKey;
  label: string;
  path: string;
  /** Visible but not built in this prototype phase. */
  deferred?: boolean;
}

export interface NavDomain {
  key: 'work' | 'operations' | 'growth' | 'analytics' | 'services' | 'admin';
  label: string;
  icon: IconName;
  items: NavLeaf[];
}

export const DOMAINS: NavDomain[] = [
  {
    key: 'work',
    label: 'Work',
    icon: 'work',
    items: [
      { module: 'today', label: 'Today', path: '/today' },
      { module: 'customers', label: 'Customers', path: '/customers' },
      { module: 'inquiries', label: 'Inquiries', path: '/inquiries' },
      { module: 'tasks', label: 'Tasks & follow-ups', path: '/tasks' },
    ],
  },
  {
    key: 'operations',
    label: 'Operations',
    icon: 'operations',
    items: [
      { module: 'schedule', label: 'Schedule', path: '/schedule' },
      { module: 'activity', label: 'History & activity', path: '/activity' },
    ],
  },
  {
    key: 'growth',
    label: 'Growth & marketing',
    icon: 'growth',
    items: [{ module: 'campaigns', label: 'Campaigns', path: '/growth/campaigns', deferred: true }],
  },
  {
    key: 'analytics',
    label: 'Analytics',
    icon: 'analytics',
    items: [{ module: 'reports', label: 'Basic reports', path: '/reports' }],
  },
  {
    key: 'services',
    label: 'Services',
    icon: 'services',
    items: [{ module: 'services', label: 'Service requests', path: '/services', deferred: true }],
  },
  {
    key: 'admin',
    label: 'Admin',
    icon: 'admin',
    items: [
      { module: 'workspace', label: 'Workspace settings', path: '/admin/workspace' },
      { module: 'configuration', label: 'Configuration', path: '/admin/configuration' },
      { module: 'roles', label: 'Roles & access', path: '/admin/roles' },
      { module: 'branding', label: 'Branding', path: '/admin/branding' },
      { module: 'data', label: 'Prototype data', path: '/admin/data' },
    ],
  },
];

export function domainForPath(pathname: string): NavDomain | undefined {
  return DOMAINS.find((d) => d.items.some((i) => pathname === i.path || pathname.startsWith(`${i.path}/`)));
}

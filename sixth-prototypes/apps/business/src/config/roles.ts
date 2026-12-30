import type { Actor } from '@px/shared-capabilities';
import type { ModuleKey } from './nav';

/**
 * Role → module + permission matrix, ported from the repo's ROLES
 * (SX-DESIGN-NAV-001 §6a). Role-denied modules are hidden, never dimmed.
 * Shapes the prototype UI only; it is not an authorization boundary.
 */
export interface BusinessRole {
  key: string;
  label: string;
  modules: ModuleKey[] | '*';
  permissions: string[] | '*';
  person: string;
}

const WORK: ModuleKey[] = ['today', 'customers', 'inquiries', 'tasks', 'schedule', 'activity'];

export const ROLES: BusinessRole[] = [
  {
    key: 'front_office',
    label: 'Front office',
    person: 'Chris Nguyen',
    modules: [...WORK, 'services'],
    permissions: ['customers.read', 'customers.write', 'inquiries.review', 'tasks.write', 'schedule.request'],
  },
  {
    key: 'office_manager',
    label: 'Office manager',
    person: 'Maria Lopez',
    modules: [...WORK, 'reports', 'services', 'workspace', 'configuration', 'roles', 'branding', 'data'],
    permissions: ['customers.read', 'customers.write', 'inquiries.review', 'tasks.write', 'schedule.request', 'schedule.confirm', 'reports.read', 'config.write'],
  },
  { key: 'leadership', label: 'Leadership', person: 'Dr. Avery Kim', modules: '*', permissions: '*' },
  {
    key: 'clinician',
    label: 'Clinician',
    person: 'Dr. Jamie Ortiz',
    modules: ['today', 'customers', 'tasks', 'schedule'],
    permissions: ['customers.read', 'tasks.write'],
  },
  {
    key: 'marketing',
    label: 'Marketing',
    person: 'Riley Hart',
    modules: ['today', 'campaigns', 'reports'],
    permissions: ['reports.read'],
  },
  { key: 'workspace_admin', label: 'Workspace admin', person: 'Pat Morgan', modules: '*', permissions: '*' },
];

export function roleByKey(key: string): BusinessRole {
  return ROLES.find((r) => r.key === key) ?? ROLES[1];
}

export function canSee(role: BusinessRole, module: ModuleKey): boolean {
  return role.modules === '*' || role.modules.includes(module);
}

export function actorFor(role: BusinessRole): Actor {
  return {
    id: `usr_${role.key}`,
    name: role.person,
    product: 'business',
    role: role.key,
    roleLabel: role.label,
    permissions: role.permissions,
    contexts: ['business'],
  };
}

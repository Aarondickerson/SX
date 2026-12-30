import type { IconName } from '@px/design-system';
import type { HubKind } from '../data/types';

export const HUB_ICON: Record<HubKind, IconName> = {
  running: 'running',
  household: 'household',
  journal: 'journal',
  money: 'wallet',
};

export interface PersonalNavItem {
  key: string;
  label: string;
  to: string;
  icon: IconName;
}

/** Fixed places. Hubs are listed between Today and these, from the user's own data. */
export const PLACES: PersonalNavItem[] = [
  { key: 'library', label: 'Library', to: '/library', icon: 'library' },
  { key: 'people', label: 'People & sharing', to: '/people', icon: 'users' },
  { key: 'plan', label: 'Plan & usage', to: '/plan', icon: 'check' },
];

export const SETTINGS: PersonalNavItem = { key: 'settings', label: 'Settings', to: '/settings', icon: 'admin' };

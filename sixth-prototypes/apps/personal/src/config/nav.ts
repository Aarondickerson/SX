import type { IconName } from '@px/design-system';

export { HUB_ICON } from './library';

export interface PersonalNavItem {
  key: string;
  label: string;
  to: string;
  icon: IconName;
}

/** Fixed places. The user's own Hubs are listed between Today and these. */
export const PLACES: PersonalNavItem[] = [
  { key: 'library', label: 'Library', to: '/library', icon: 'library' },
  { key: 'follows', label: 'Follows', to: '/follows', icon: 'eye' },
  { key: 'import', label: 'Import', to: '/import', icon: 'inbox' },
  { key: 'people', label: 'People & sharing', to: '/people', icon: 'users' },
];

export const ACCOUNT: PersonalNavItem[] = [
  { key: 'brand', label: 'Brand kit', to: '/brand', icon: 'sparkle' },
  { key: 'plan', label: 'Plan & usage', to: '/plan', icon: 'wallet' },
  { key: 'settings', label: 'Settings', to: '/settings', icon: 'admin' },
];

export const PROTOTYPE: PersonalNavItem = { key: 'concepts', label: 'Compare concepts', to: '/concepts', icon: 'board' };

export const ALL_PLACES = [...PLACES, ...ACCOUNT, PROTOTYPE];

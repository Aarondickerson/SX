import { collection, createLocalStore, useStore } from '@px/prototype-data';
import { seedPersonal } from './seed';
import type { LifeRecord, PersonalState } from './types';

export const personalStore = createLocalStore<PersonalState>({ app: 'personal', version: 1, seed: seedPersonal });

export const records = collection(personalStore, 'records', 'rec');
export const hubs = collection(personalStore, 'hubs', 'hub');
export const members = collection(personalStore, 'members', 'mem');

export function usePersonal<T>(select: (s: PersonalState) => T): T {
  return useStore(personalStore, select);
}

/** Private records stay with their owner; shared ones are visible to the people they're shared with. */
export function visibleTo(memberId: string, r: LifeRecord): boolean {
  if (r.ownerId === memberId) return true;
  if (r.private) return false;
  return r.sharedWith.includes(memberId);
}

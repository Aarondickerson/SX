import { collection, createLocalStore, useStore } from '@px/prototype-data';
import type { AppNotification } from '@px/shared-capabilities';
import { seedDemo, seedFresh } from './seed';
import type { Hub, LifeRecord, Member, PersonalState } from './types';

export const personalStore = createLocalStore<PersonalState>({ app: 'personal', version: 2, seed: seedFresh });

export const records = collection(personalStore, 'records', 'rec');
export const hubs = collection(personalStore, 'hubs', 'hub');
export const members = collection(personalStore, 'members', 'mem');
export const follows = collection(personalStore, 'follows', 'fol');
export const memories = collection(personalStore, 'memories', 'mmy');

export function usePersonal<T>(select: (s: PersonalState) => T): T {
  return useStore(personalStore, select);
}

/** Restart from the welcome screen (no account). */
export function resetToFresh() {
  personalStore.reset();
}

/** Replace everything with the demo household. */
export function loadDemo() {
  personalStore.reset();
  personalStore.setState(seedDemo());
}

export function patch(update: Partial<PersonalState> | ((s: PersonalState) => PersonalState)) {
  personalStore.setState(update);
}

export function notify(n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) {
  personalStore.setState((s) => ({
    ...s,
    notifications: [{ ...n, id: `ntf_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, createdAt: new Date().toISOString(), read: false }, ...s.notifications],
  }));
}

export const isAdult = (m?: Member) => !!m && (m.role === 'owner' || m.role === 'adult');

/** A Hub is visible to its owner and, for household Hubs, to its members. */
export function canSeeHub(memberId: string, h: Hub): boolean {
  return h.ownerId === memberId || (h.context === 'household' && h.memberIds.includes(memberId));
}

/** Private records stay with their owner; others need the Hub and an explicit share (P06-D03). */
export function visibleTo(memberId: string, r: LifeRecord, hubList?: Hub[]): boolean {
  if (r.ownerId === memberId) return true;
  if (r.private) return false;
  const hub = hubList?.find((h) => h.id === r.hubId);
  if (hub && !canSeeHub(memberId, hub)) return false;
  return r.sharedWith.includes(memberId);
}

export function memberName(s: PersonalState, id?: string): string | undefined {
  return s.members.find((m) => m.id === id)?.name;
}

export function firstName(s: PersonalState, id?: string): string {
  return memberName(s, id)?.split(' ')[0] ?? 'Someone';
}

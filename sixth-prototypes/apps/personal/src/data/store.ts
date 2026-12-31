import { useSyncExternalStore } from 'react';
import { collection, createLocalStore, useStore } from '@px/prototype-data';
import type { AppNotification } from '@px/shared-capabilities';
import { DEFAULT_KIT } from '../brand/brandkit';
import { DEFAULT_PREFS, seedDemo, seedFresh } from './seed';
import type { BrandKit, Hub, LifeRecord, Member, PersonalState, Prefs } from './types';

export const personalStore = createLocalStore<PersonalState>({ app: 'personal', version: 3, seed: seedFresh, onWriteFailure: 'roll-back' });

export const STORAGE_FULL_MESSAGE =
  "This browser's storage for the prototype is full, so that change wasn't saved and has been undone. Remove some attachments or use smaller files, then try again. Start over in Settings clears everything.";

/** False when the most recent write was refused (the store rolled it back). */
export const lastWriteSaved = () => personalStore.lastWriteError() === null;

export function useWriteError() {
  return useSyncExternalStore(personalStore.subscribe, personalStore.lastWriteError, personalStore.lastWriteError);
}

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

/** Each person's own brand kit (independent accounts); the default until they save one. */
export const kitOf = (s: PersonalState, memberId: string): BrandKit => s.brandKits[memberId] ?? DEFAULT_KIT;
export const prefsOf = (s: PersonalState, memberId: string): Prefs => s.prefsBy[memberId] ?? DEFAULT_PREFS;

export function setPrefsFor(memberId: string, p: Partial<Prefs>) {
  patch((s) => ({ ...s, prefsBy: { ...s.prefsBy, [memberId]: { ...prefsOf(s, memberId), ...p } } }));
}

export function setKitFor(memberId: string, kit: BrandKit) {
  patch((s) => ({ ...s, brandKits: { ...s.brandKits, [memberId]: kit } }));
}

/** Hubs a member can add to: their own, and household Hubs they belong to. */
export const writableHubs = (s: PersonalState, memberId: string) => s.hubs.filter((h) => canSeeHub(memberId, h));

type Changes = Partial<Omit<LifeRecord, 'id' | 'pendingEdit'>>;

/** True when this change by a simulated child needs an adult's OK (P03-D06). */
export function needsApproval(me: Member, r: LifeRecord, changes: Changes): boolean {
  if (isAdult(me) || r.ownerId === me.id) return false;
  const keys = Object.keys(changes);
  const ticking = keys.every((k) => k === 'done' || k === 'stage' || k === 'progress');
  return !(ticking && r.assigneeId === me.id);
}

/**
 * Applies an edit, or holds it for approval when a simulated child changes an
 * adult's shared record. Returns 'held' when it is waiting for an adult.
 */
export function editRecordAs(me: Member, r: LifeRecord, changes: Changes): 'saved' | 'held' {
  if (needsApproval(me, r, changes)) {
    records.update(r.id, { pendingEdit: { by: me.id, at: new Date().toISOString(), changes: { ...(r.pendingEdit?.changes ?? {}), ...changes } } });
    return 'held';
  }
  records.update(r.id, changes);
  return 'saved';
}

export function approveEdit(r: LifeRecord) {
  if (!r.pendingEdit) return;
  personalStore.setState((s) => ({
    ...s,
    records: s.records.map((x) => {
      if (x.id !== r.id) return x;
      const next = { ...x, ...r.pendingEdit!.changes };
      delete next.pendingEdit;
      return next;
    }),
  }));
}

export function declineEdit(r: LifeRecord) {
  personalStore.setState((s) => ({
    ...s,
    records: s.records.map((x) => {
      if (x.id !== r.id) return x;
      const next = { ...x };
      delete next.pendingEdit;
      return next;
    }),
  }));
}

/**
 * Changes who is in a household Hub. Removing someone revokes their access to
 * its shared records; adding someone shares its shared (non-private) records
 * with them. Private records never change.
 */
export function setHubMembers(hub: Hub, memberIds: string[]) {
  const next = Array.from(new Set([hub.ownerId, ...memberIds]));
  const removed = hub.memberIds.filter((m) => !next.includes(m));
  const added = next.filter((m) => !hub.memberIds.includes(m));
  personalStore.setState((s) => ({
    ...s,
    hubs: s.hubs.map((h) => (h.id === hub.id ? { ...h, memberIds: next } : h)),
    records: s.records.map((r) => {
      if (r.hubId !== hub.id || r.private) return r;
      let shared = r.sharedWith.filter((x) => !removed.includes(x));
      if (added.length && r.sharedWith.length > 0) shared = Array.from(new Set([...shared, ...added.filter((x) => x !== r.ownerId)]));
      return shared.length === r.sharedWith.length && shared.every((x, i) => x === r.sharedWith[i]) ? r : { ...r, sharedWith: shared };
    }),
  }));
  return { removed, added };
}

/** What removing a Hub would do for this member: their own records go; other members' records stay. */
export function hubRemovalPlan(s: PersonalState, me: Member, hub: Hub) {
  const inHub = s.records.filter((r) => r.hubId === hub.id);
  const mine = inHub.filter((r) => r.ownerId === me.id);
  const othersKeep = inHub.length > mine.length;
  const candidates = hub.memberIds.filter((id) => id !== me.id && inHub.some((r) => r.ownerId === id));
  const byAdult = candidates.map((id) => s.members.find((m) => m.id === id)).filter((m): m is Member => !!m).sort((a, b) => Number(isAdult(b)) - Number(isAdult(a)));
  return { mine: mine.length, othersKeep, newOwner: othersKeep ? byAdult[0] : undefined };
}

export function removeHubAs(me: Member, hub: Hub) {
  const s = personalStore.getState();
  const plan = hubRemovalPlan(s, me, hub);
  personalStore.setState((x) => ({
    ...x,
    records: x.records.filter((r) => !(r.hubId === hub.id && r.ownerId === me.id)),
    hubs: plan.othersKeep && plan.newOwner
      ? x.hubs.map((h) => (h.id === hub.id ? { ...h, ownerId: plan.newOwner!.id, memberIds: h.memberIds.filter((m) => m !== me.id) } : h))
      : x.hubs.filter((h) => h.id !== hub.id),
  }));
  return plan;
}

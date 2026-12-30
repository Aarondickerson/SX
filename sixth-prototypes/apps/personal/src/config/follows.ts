import { hubFrom } from '../data/seed';
import { hubs, personalStore } from '../data/store';
import type { Follow, HubTemplate } from '../data/types';

/** Where an added Follow match lands: Running for races, Going out for films and music. */
export function ensureHubForFollow(f: Follow, ownerId: string): string {
  const template: HubTemplate = f.kind === 'races' ? 'running' : 'going_out';
  const s = personalStore.getState();
  const existing = s.hubs.find((h) => h.template === template && h.ownerId === ownerId);
  if (existing) return existing.id;
  return hubs.create(hubFrom(`hub_${template}_${Date.now().toString(36)}`, template, s.hubs.length, ownerId, [], 'sixth')).id;
}

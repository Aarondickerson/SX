import { useState } from 'react';
import { ConfirmDialog, useAnnouncer } from '@px/design-system';
import type { FollowMatch } from './fixtures';
import { TEMPLATES } from './library';
import { hubFrom } from '../data/seed';
import { follows, hubs, personalStore, records } from '../data/store';
import type { Follow, HubTemplate } from '../data/types';

const templateFor = (f: Follow): HubTemplate => (f.kind === 'races' ? 'running' : 'going_out');

/** The person's own Hub an added match lands in: Running for races, Going out for films and music. */
export function hubForFollow(f: Follow, ownerId: string) {
  return personalStore.getState().hubs.find((h) => h.template === templateFor(f) && h.ownerId === ownerId);
}

/**
 * Adds a Follow match to the calendar. When no Hub fits, it asks before
 * creating one; a Hub is never created silently.
 */
export function useAddMatch(ownerId: string) {
  const { announce } = useAnnouncer();
  const [asking, setAsking] = useState<{ f: Follow; m: FollowMatch } | null>(null);

  const write = (f: Follow, m: FollowMatch, hubId: string, hubName: string) => {
    records.create({ hubId, type: 'event', title: m.title, date: m.date, notes: m.where, ownerId, sharedWith: [], source: 'follow', sourceLabel: m.source, stage: 'todo' });
    follows.update(f.id, { added: [...f.added, m.id] });
    announce(`Added to ${hubName}: ${m.title}`, { tone: 'good' });
  };

  const add = (f: Follow, m: FollowMatch) => {
    const h = hubForFollow(f, ownerId);
    if (h) write(f, m, h.id, h.name);
    else setAsking({ f, m });
  };

  const name = asking ? TEMPLATES[templateFor(asking.f)].name : '';
  const dialog = (
    <ConfirmDialog
      open={!!asking}
      title={`Create a ${name} Hub?`}
      description={`You don’t have a ${name} Hub yet. Sixth will create one just for you and add “${asking?.m.title ?? ''}” to it.`}
      confirmLabel={`Create ${name} and add`}
      onCancel={() => setAsking(null)}
      onConfirm={() => {
        if (!asking) return;
        const tpl = templateFor(asking.f);
        const s = personalStore.getState();
        const h = hubs.create(hubFrom(`hub_${tpl}_${Date.now().toString(36)}`, tpl, s.hubs.length, ownerId, [], 'sixth'));
        write(asking.f, asking.m, h.id, h.name);
        setAsking(null);
      }}
    />
  );
  return { add, dialog };
}

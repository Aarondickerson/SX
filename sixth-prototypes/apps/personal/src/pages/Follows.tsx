import { useState, type FormEvent } from 'react';
import { Button, ConfirmDialog, EmptyState, Field, Input, SectionHeading, Select, SimulatedTag, Status, useAnnouncer } from '@px/design-system';
import { DISTANCES, FILMS_SOURCE, MUSIC_SOURCE, RACES_SOURCE, followMatches } from '../config/fixtures';
import { ensureHubForFollow } from '../config/follows';
import { follows, records, usePersonal } from '../data/store';
import type { Follow } from '../data/types';
import { dayTimeFmt } from '../hub/recordUi';
import { useMe, usePersonalShell } from '../shell/PersonalShell';
import { Page, PageHeader } from '../ui/Page';

const KIND_LABEL: Record<Follow['kind'], string> = { films: 'Films', music: 'Live music', races: 'Races', custom: 'Other' };
const SOURCE_FOR: Record<Follow['kind'], string[]> = { films: [FILMS_SOURCE], music: [MUSIC_SOURCE], races: [RACES_SOURCE], custom: [] };

/** Follows (P03-D04, P07-D06): official sources only, disclosed; matches are relevant, never a feed. */
export function FollowsPage() {
  const me = useMe();
  const { askSixth } = usePersonalShell();
  const { announce } = useAnnouncer();
  const list = usePersonal((s) => s.follows.filter((f) => f.ownerId === me.id));
  const [form, setForm] = useState({ topic: '', kind: 'films' as Follow['kind'], radius: 20 });
  const [err, setErr] = useState<string>();
  const [del, setDel] = useState<Follow | null>(null);
  const all = followMatches();

  const create = (e: FormEvent) => {
    e.preventDefault();
    if (!form.topic.trim()) return setErr('What should Sixth follow?');
    setErr(undefined);
    follows.create({ topic: form.topic.trim(), kind: form.kind, sources: SOURCE_FOR[form.kind], radiusMiles: form.kind === 'music' || form.kind === 'races' ? form.radius : undefined, status: 'active', ownerId: me.id, dismissed: [], added: [] });
    announce(`Following ${form.topic}.`, { tone: 'good' });
    setForm({ ...form, topic: '' });
  };

  const matchesFor = (f: Follow) => all.filter((m) => m.kind === f.kind && (f.radiusMiles === undefined || (DISTANCES[m.id] ?? 0) <= f.radiusMiles));

  return (
    <Page wide>
      <PageHeader
        eyebrow="Follows"
        title="Things you follow"
        intro="Sixth watches official listings for topics you choose and shows matches here and on Today. No public feed, no ranking for pay; any referral is disclosed."
        decisions={['P03-D04', 'P07-D06', 'P02-D04']}
        actions={<SimulatedTag>Synthetic listings</SimulatedTag>}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <form onSubmit={create} noValidate aria-label="New follow" className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
          <h2 className="text-[16px] font-semibold text-ink">Follow something</h2>
          <Field label="Topic" error={err}>
            {(p) => <Input {...p} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Jazz concerts" />}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kind">
              {(p) => (
                <Select {...p} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Follow['kind'] })}>
                  {(Object.keys(KIND_LABEL) as Follow['kind'][]).map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABEL[k]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            {(form.kind === 'music' || form.kind === 'races') && (
              <Field label="Within (miles)">
                {(p) => (
                  <Select {...p} value={String(form.radius)} onChange={(e) => setForm({ ...form, radius: Number(e.target.value) })}>
                    {[5, 10, 20, 40].map((n) => (
                      <option key={n} value={n}>
                        {n} miles
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            )}
          </div>
          <p className="text-xs text-muted">Sources: {SOURCE_FOR[form.kind].join(', ') || 'none available for this kind yet — matches won’t appear'}</p>
          <Button type="submit" icon="plus" className="self-start">
            Follow
          </Button>
        </form>
        <section aria-label="Ask Sixth" className="flex flex-col gap-2 rounded-card border border-ai-border bg-ai-surface p-4">
          <h2 className="text-[16px] font-semibold text-ink">Or ask Sixth</h2>
          {['Follow horror films at local theaters', 'Follow jazz concerts within 20 miles', 'Find 5K races within 25 miles', 'Run a 5K under 30 minutes by March'].map((t) => (
            <Button key={t} variant="quiet" className="justify-start" icon="sparkle" onClick={() => askSixth(t)}>
              {t}
            </Button>
          ))}
        </section>
      </div>

      <section aria-labelledby="fl-h">
        <SectionHeading id="fl-h" title="Your follows" />
        {list.length === 0 ? (
          <EmptyState icon="eye" title="Not following anything yet" body="Follow films, concerts or races and matches will show up here." />
        ) : (
          <ul role="list" className="mt-3 flex flex-col gap-4">
            {list.map((f) => {
              const ms = matchesFor(f);
              const open = ms.filter((m) => !f.dismissed.includes(m.id));
              return (
                <li key={f.id} aria-label={`Follow ${f.topic}`} className="rounded-card border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-ink">{f.topic}</h3>
                    <Status tone={f.status === 'active' ? 'good' : 'neutral'}>{f.status === 'active' ? 'Active' : 'Paused'}</Status>
                    <span className="text-xs text-muted">
                      {KIND_LABEL[f.kind]}
                      {f.radiusMiles ? ` · within ${f.radiusMiles} mi` : ''} · from {f.sources.join(', ') || 'no source yet'}
                    </span>
                    <div className="ml-auto flex gap-1">
                      <Button size="sm" variant="quiet" onClick={() => { follows.update(f.id, { status: f.status === 'active' ? 'paused' : 'active' }); announce(f.status === 'active' ? `Paused ${f.topic}` : `Resumed ${f.topic}`); }}>
                        {f.status === 'active' ? 'Pause' : 'Resume'}
                      </Button>
                      <Button size="sm" variant="quiet" icon="trash" onClick={() => setDel(f)} aria-label={`Stop following ${f.topic}`}>
                        Stop
                      </Button>
                    </div>
                  </div>
                  {f.status === 'paused' ? (
                    <p className="mt-2 text-sm text-muted">Paused — no new matches.</p>
                  ) : open.length === 0 ? (
                    <p className="mt-2 text-sm text-muted">No matches right now.</p>
                  ) : (
                    <ul role="list" className="mt-3 divide-y divide-line">
                      {open.map((m) => {
                        const added = f.added.includes(m.id);
                        return (
                          <li key={m.id} className="flex flex-wrap items-center gap-3 py-2">
                            <span className="min-w-0 flex-1">
                              <span className="block text-[14px] text-ink">{m.title}</span>
                              <span className="block text-xs text-muted">
                                {dayTimeFmt.format(new Date(m.date))} · {m.where} · source: {m.source}
                              </span>
                              {m.referral && <span className="block text-xs text-warn-text">Disclosure: {m.referral}</span>}
                            </span>
                            {added ? (
                              <Status tone="good">On your calendar</Status>
                            ) : (
                              <>
                                <Button size="sm" variant="quiet" onClick={() => follows.update(f.id, { dismissed: [...f.dismissed, m.id] })}>
                                  Not interested
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    const hubId = ensureHubForFollow(f, me.id);
                                    records.create({ hubId, type: 'event', title: m.title, date: m.date, notes: m.where, ownerId: me.id, sharedWith: [], source: 'follow', sourceLabel: m.source, stage: 'todo' });
                                    follows.update(f.id, { added: [...f.added, m.id] });
                                    announce(`Added ${m.title} to your calendar.`, { tone: 'good' });
                                  }}
                                >
                                  Add to calendar
                                </Button>
                              </>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {f.dismissed.length > 0 && (
                    <button type="button" className="mt-2 text-xs text-accent underline" onClick={() => follows.update(f.id, { dismissed: [] })}>
                      Show {f.dismissed.length} hidden
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={!!del}
        title={`Stop following ${del?.topic ?? ''}?`}
        description="Matches stop appearing. Events you already added stay on your calendar."
        confirmLabel="Stop following"
        tone="danger"
        onCancel={() => setDel(null)}
        onConfirm={() => {
          if (del) follows.remove(del.id);
          announce(`Stopped following ${del?.topic}.`);
          setDel(null);
        }}
      />
    </Page>
  );
}

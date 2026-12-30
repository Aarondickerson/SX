import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Icon, IconButton, Input, Modal, Page, PageHeader, SectionHeading, Segmented, SimulatedTag, Status, useAnnouncer, Grid, GridItem } from '@px/design-system';
import { HUB_ICON, LIBRARY, TEMPLATES, type Availability } from '../config/library';
import { createHubs, proposeHubs } from '../config/intelligence';
import { hubs as hubsCol, isAdult } from '../data/store';
import type { CapabilityKey, Hub, HubTemplate } from '../data/types';
import { useMe, usePersonalShell, useVisibleHubs } from '../shell/PersonalShell';
import { decisions } from '../ui/Page';

const AVAIL: Record<Availability, { tone: 'good' | 'accent' | 'neutral'; label: string }> = {
  functional: { tone: 'good', label: 'Works' },
  simulated: { tone: 'accent', label: 'Simulated' },
  later: { tone: 'neutral', label: 'Later' },
};

/** Capability library and Hub templates (P02-D03, P04-D04). */
export function LibraryPage() {
  const me = useMe();
  const navigate = useNavigate();
  const { askSixth } = usePersonalShell();
  const { announce } = useAnnouncer();
  const mine = useVisibleHubs();
  const [make, setMake] = useState<{ template: HubTemplate; name: string; context: Hub['context']; capabilities: CapabilityKey[] } | null>(null);
  const [err, setErr] = useState<string>();

  const start = (t: HubTemplate) => {
    const d = TEMPLATES[t];
    setErr(undefined);
    setMake({ template: t, name: d.name, context: me.role === 'child' ? 'personal' : d.context, capabilities: [...d.capabilities] });
  };

  const create = () => {
    if (!make) return;
    if (!make.name.trim()) return setErr('Give the Hub a name.');
    if (!make.capabilities.length) return setErr('Pick at least one capability.');
    const [p] = proposeHubs([make.template]);
    const [h] = createHubs([{ ...p, name: make.name.trim(), context: make.context, capabilities: make.capabilities }], me.id, 'user');
    setMake(null);
    announce(`Created ${h.name}.`, { tone: 'good' });
    navigate(`/hubs/${h.id}`);
  };

  const move = (h: Hub, dir: -1 | 1) => {
    const i = mine.findIndex((x) => x.id === h.id);
    const other = mine[i + dir];
    if (!other) return;
    hubsCol.update(h.id, { order: other.order });
    hubsCol.update(other.id, { order: h.order === other.order ? h.order + dir : h.order });
    announce(`Moved ${h.name} ${dir < 0 ? 'up' : 'down'}.`, { toast: false });
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Library"
        title="Build your Hubs"
        description="Start from a template, build your own from the capability library, or ask Sixth to propose one. Every Hub uses the same governed building blocks."
        meta={decisions(['P02-D03', 'P04-D04', 'P05-D04'])}
        actions={
          <Button icon="sparkle" variant="primary" onClick={() => askSixth('Create a hub for my book club')}>
            Ask Sixth for a Hub
          </Button>
        }
      />

      <section aria-labelledby="mine-h">
        <SectionHeading id="mine-h" title="Your Hubs" />
        {mine.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No Hubs yet — pick a template below.</p>
        ) : (
          <ul role="list" className="mt-3 divide-y divide-line rounded-card border border-line bg-surface">
            {mine.map((h, i) => (
              <li key={h.id} className="flex items-center gap-3 px-3 py-2">
                <Icon name={HUB_ICON[h.template]} size={18} className="text-accent" />
                <Link to={`/hubs/${h.id}`} className="min-w-0 flex-1 rounded-control py-2">
                  <span className="block truncate text-sm font-medium text-ink">{h.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {h.context === 'household' ? 'Household' : 'Just you'} · {h.capabilities.length} capabilities · made by {h.createdBy === 'user' ? 'you' : h.createdBy === 'onboarding' ? 'onboarding' : 'Sixth'}
                  </span>
                </Link>
                <IconButton icon="chevronLeft" className="rotate-90" label={`Move ${h.name} up`} disabled={i === 0} onClick={() => move(h, -1)} />
                <IconButton icon="chevronRight" className="rotate-90" label={`Move ${h.name} down`} disabled={i === mine.length - 1} onClick={() => move(h, 1)} />
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-muted">Rename, change capabilities, share or remove a Hub from its Hub settings.</p>
      </section>

      <section aria-labelledby="tpl-h">
        <SectionHeading id="tpl-h" title="Templates" />
        <div className="mt-3">
        <Grid as="ul">
          {(Object.keys(TEMPLATES) as HubTemplate[]).map((t) => {
            const d = TEMPLATES[t];
            return (
              <GridItem as="li" key={t} span={{ sm: 4, md: 4, lg: 4 }} className="flex min-w-0 flex-col gap-2 rounded-card border border-line bg-surface p-4">
                <div className="flex items-center gap-2">
                  <Icon name={HUB_ICON[t]} size={20} className="text-accent" />
                  <h3 className="text-body font-semibold text-ink">{t === 'custom' ? 'Custom Hub' : d.name}</h3>
                  <span className="ml-auto text-micro text-muted">{d.context === 'household' ? 'Household' : 'Personal'}</span>
                </div>
                <p className="text-caption text-ink-strong">{d.why}</p>
                <p className="text-xs text-muted">{d.capabilities.map((c) => LIBRARY.find((l) => l.key === c)?.label).join(' · ')}</p>
                <Button size="sm" className="mt-auto self-start" icon="plus" onClick={() => start(t)} aria-label={`Use the ${t === 'custom' ? 'custom' : d.name} template`}>
                  Use template
                </Button>
              </GridItem>
            );
          })}
        </Grid>
        </div>
      </section>

      <section aria-labelledby="cap-h">
        <SectionHeading id="cap-h" title="Capability library" />
        <div className="mt-3">
        <Grid as="ul">
          {LIBRARY.map((c) => (
            <GridItem as="li" key={c.key} span={{ sm: 4, md: 4, lg: 6 }} className="flex min-w-0 items-start gap-3 rounded-input border border-line bg-surface px-3 py-3">
              <Icon name={c.icon} size={18} className="mt-1 text-muted" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-ink">{c.label}</span>
                  <Status tone={AVAIL[c.availability].tone}>{AVAIL[c.availability].label}</Status>
                </div>
                <p className="text-caption text-ink-strong">{c.summary}</p>
                {c.note && <p className="text-xs text-muted">{c.note}</p>}
                <p className="font-mono text-micro text-muted">{c.decisions.join(' · ')}</p>
              </div>
            </GridItem>
          ))}
        </Grid>
        </div>
      </section>

      <Modal
        open={!!make}
        onClose={() => setMake(null)}
        title={make ? `New ${make.template === 'custom' ? 'custom' : TEMPLATES[make.template].name} Hub` : 'New Hub'}
        footer={
          <>
            <Button variant="quiet" onClick={() => setMake(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={create}>
              Create Hub
            </Button>
          </>
        }
      >
        {make && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-caption font-medium text-ink-strong">
              Name
              <Input value={make.name} onChange={(e) => setMake({ ...make, name: e.target.value })} aria-invalid={!!err && !make.name.trim()} />
            </label>
            <div className="flex flex-col gap-2">
              <span className="text-caption font-medium text-ink-strong">Who it’s for</span>
              <Segmented
                label="Who it’s for"
                value={make.context}
                onChange={(v) => setMake({ ...make, context: v })}
                options={isAdult(me) ? [{ value: 'personal', label: 'Just me' }, { value: 'household', label: 'Household' }] : [{ value: 'personal', label: 'Just me' }]}
              />
            </div>
            <fieldset>
              <legend className="text-caption font-medium text-ink-strong">Includes</legend>
              <div className="mt-1 flex flex-wrap gap-2">
                {LIBRARY.filter((c) => c.availability !== 'later').map((c) => {
                  const on = make.capabilities.includes(c.key);
                  return (
                    <button
                      key={c.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setMake({ ...make, capabilities: on ? make.capabilities.filter((x) => x !== c.key) : [...make.capabilities, c.key] })}
                      className={on ? 'min-h-control-sm rounded-full border border-accent bg-accent-subtle px-3 text-caption font-medium text-ink' : 'min-h-control-sm rounded-full border border-line px-3 text-caption text-muted hover:text-ink'}
                    >
                      {on && <span aria-hidden="true">✓ </span>}
                      {c.label}
                      {c.availability === 'simulated' && ' (simulated)'}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            {err && (
              <p role="alert" className="text-caption text-bad-text">
                {err}
              </p>
            )}
            <p className="flex items-center gap-2 text-xs text-muted">
              Starter items are added so the Hub isn’t empty; delete them any time. <SimulatedTag />
            </p>
          </div>
        )}
      </Modal>
    </Page>
  );
}

import { useState, type FormEvent, type ReactNode } from 'react';
import { Button, cn, Icon, Input, Page, PageHeader, Segmented, SimulatedTag, useAnnouncer, useBreakpoint } from '@px/design-system';
import { isSameDay } from '@px/prototype-data';
import { HUB_ICON } from '../config/library';
import { hubs as hubsCol, patch, usePersonal, visibleTo } from '../data/store';
import type { Hub, LifeRecord } from '../data/types';
import { dayFmt, whenLabel } from '../hub/recordUi';
import { useMe, useVisibleHubs } from '../shell/PersonalShell';
import { decisions } from '../ui/Page';

type SectionKey = 'today' | 'todo' | 'renewals' | 'hubs';
const SECTION_LABEL: Record<SectionKey, string> = { today: 'Today', todo: 'To do', renewals: 'Renewals', hubs: 'Hubs' };
const DEFAULT_ORDER: SectionKey[] = ['today', 'todo', 'renewals', 'hubs'];

interface Data {
  today: LifeRecord[];
  todo: LifeRecord[];
  renewals: LifeRecord[];
  hubs: Hub[];
  count: (h: Hub) => number;
}

function useData(): Data {
  const me = useMe();
  const s = usePersonal((x) => x);
  const hubs = useVisibleHubs();
  const mine = s.records.filter((r) => visibleTo(me.id, r, s.hubs) && !r.pendingApproval);
  const soon = Date.now() + 8 * 86_400_000;
  return {
    today: mine.filter((r) => (r.type === 'event' || r.type === 'reminder') && r.date && isSameDay(r.date)),
    todo: mine.filter((r) => r.type === 'task' && !r.done).sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9')).slice(0, 5),
    renewals: mine.filter((r) => r.type === 'bill' && r.date && new Date(r.date).getTime() <= soon),
    hubs,
    count: (h) => mine.filter((r) => r.hubId === h.id).length,
  };
}

function Items({ list, empty }: { list: LifeRecord[]; empty: string }) {
  if (!list.length) return <p className="text-caption text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col gap-1">
      {list.map((r) => (
        <li key={r.id} className="flex justify-between gap-2 text-caption">
          <span className="truncate text-ink">{r.title}</span>
          <span className="shrink-0 text-muted">{r.date ? whenLabel(r).replace(/^\w+, /, '') : ''}</span>
        </li>
      ))}
    </ul>
  );
}

function Frame({ id, title, subtitle, children, notes, decision }: { id: string; title: string; subtitle: string; children: ReactNode; notes: string[]; decision: string }) {
  return (
    <section aria-labelledby={`c-${id}`} data-testid={`concept-${id}`} className="flex min-w-0 flex-col gap-3">
      <header>
        <p className="eyebrow">Concept {id.toUpperCase()}</p>
        <h2 id={`c-${id}`} className="text-h3 font-semibold text-ink">
          {title}
        </h2>
        <p className="text-caption text-ink-strong">{subtitle}</p>
      </header>
      <div className="min-h-96 overflow-hidden rounded-card border border-line bg-bg">{children}</div>
      <ul className="list-disc pl-4 text-caption text-muted">
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
      <p className="font-mono text-micro text-muted">{decision}</p>
    </section>
  );
}

/** Concept A — Sixth generates the whole layout; it can change on every regeneration. */
function ConceptA({ d }: { d: Data }) {
  const layout = usePersonal((s) => s.concepts.aLayout);
  const { announce } = useAnnouncer();
  const layouts = [
    { name: 'Morning briefing', order: ['today', 'todo', 'renewals', 'hubs'] as SectionKey[], hero: 'Big day ahead — here’s the plan.' },
    { name: 'Focus board', order: ['todo', 'hubs', 'today', 'renewals'] as SectionKey[], hero: 'Three things matter most.' },
    { name: 'Money-first', order: ['renewals', 'todo', 'today', 'hubs'] as SectionKey[], hero: 'A renewal is coming up.' },
  ];
  const L = layouts[layout % layouts.length];
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 bg-ai-surface px-3 py-2">
        <span className="text-micro text-ink-strong">
          Generated: <strong>{L.name}</strong>
        </span>
        <Button size="sm" variant="quiet" icon="refresh" onClick={() => { patch((s) => ({ ...s, concepts: { ...s.concepts, aLayout: (s.concepts.aLayout + 1) % layouts.length } })); announce('Concept A regenerated its layout.', { toast: false }); }}>
          Regenerate
        </Button>
      </div>
      <div className={cn('grid flex-1 gap-2 p-3', layout % 3 === 1 ? 'grid-cols-2' : 'grid-cols-1')}>
        <p className={cn('text-h3 font-semibold text-ink', layout % 3 === 1 && 'col-span-2')}>{L.hero}</p>
        {L.order.map((k) => (
          <div key={k} className={cn('rounded-input p-3', layout % 3 === 2 ? 'border-l-4 border-highlight bg-surface' : 'bg-surface')}>
            <div className="mb-1 text-micro font-semibold uppercase tracking-wide text-muted">{k === 'today' ? 'Happening' : k === 'todo' ? 'Next actions' : k === 'renewals' ? 'Money watch' : 'Spaces'}</div>
            {k === 'hubs' ? (
              <p className="text-caption text-ink">{d.hubs.map((h) => h.name).join(' · ') || 'No Hubs'}</p>
            ) : (
              <Items list={d[k]} empty="Nothing" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Concept B — governed shell; the user reshapes it with commands to Sixth. */
function ConceptB({ d }: { d: Data }) {
  const c = usePersonal((s) => s.concepts);
  const { announce } = useAnnouncer();
  const [cmd, setCmd] = useState('');
  const order = (c.bOrder.length ? c.bOrder : DEFAULT_ORDER) as SectionKey[];
  const run = (e: FormEvent) => {
    e.preventDefault();
    const t = cmd.trim().toLowerCase();
    const key = (Object.keys(SECTION_LABEL) as SectionKey[]).find((k) => t.includes(k) || t.includes(SECTION_LABEL[k].toLowerCase()));
    let next = { ...c, bOrder: order as string[] };
    let msg = '';
    if (t === 'reset') {
      next = { ...c, bOrder: [], bHidden: [] };
      msg = 'Reset to the standard layout';
    } else if (key && /hide/.test(t)) {
      next.bHidden = Array.from(new Set([...c.bHidden, key]));
      msg = `Hid ${SECTION_LABEL[key]}`;
    } else if (key && /show/.test(t)) {
      next.bHidden = c.bHidden.filter((x) => x !== key);
      msg = `Showing ${SECTION_LABEL[key]}`;
    } else if (key && /first|top|up/.test(t)) {
      next.bOrder = [key, ...order.filter((x) => x !== key)];
      msg = `Moved ${SECTION_LABEL[key]} to the top`;
    } else if (key && /last|bottom|down/.test(t)) {
      next.bOrder = [...order.filter((x) => x !== key), key];
      msg = `Moved ${SECTION_LABEL[key]} to the bottom`;
    } else {
      msg = `Didn’t understand “${cmd}”. Try “hide renewals”, “move hubs first”, or “reset”.`;
      announce(msg, { toast: false });
      next.bLog = [msg, ...c.bLog].slice(0, 4);
      patch((s) => ({ ...s, concepts: next }));
      setCmd('');
      return;
    }
    next.bLog = [msg, ...c.bLog].slice(0, 4);
    patch((s) => ({ ...s, concepts: next }));
    announce(`Concept B: ${msg}.`, { toast: false });
    setCmd('');
  };
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-1 flex-col gap-2 p-3">
        {order
          .filter((k) => !c.bHidden.includes(k))
          .map((k) => (
            <div key={k} className="rounded-input border border-line bg-surface p-3">
              <div className="mb-1 text-caption font-semibold text-ink">{SECTION_LABEL[k]}</div>
              {k === 'hubs' ? (
                <ul className="flex flex-wrap gap-2">
                  {d.hubs.map((h) => (
                    <li key={h.id} className="rounded-full bg-elevated px-2 py-1 text-caption text-ink">
                      {h.name}
                    </li>
                  ))}
                </ul>
              ) : (
                <Items list={d[k]} empty="Nothing here." />
              )}
            </div>
          ))}
        {c.bHidden.length > 0 && <p className="text-micro text-muted">Hidden: {c.bHidden.map((k) => SECTION_LABEL[k as SectionKey]).join(', ')}</p>}
      </div>
      <form onSubmit={run} className="flex gap-2 border-t border-line bg-surface p-2">
        <Input aria-label="Concept B command" placeholder="hide renewals · move hubs first" value={cmd} onChange={(e) => setCmd(e.target.value)} className="flex-1 text-caption" />
        <Button type="submit" size="sm" disabled={!cmd.trim()}>
          Apply
        </Button>
      </form>
      {c.bLog.length > 0 && (
        <ul aria-label="Concept B changes" className="border-t border-line bg-surface px-3 py-2 text-micro text-muted">
          {c.bLog.map((l, i) => (
            <li key={i}>✓ {l}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

const COVERS: Hub['style']['cover'][] = ['none', 'lines', 'dots', 'arc'];
const TINTS = ['#2F7D5B', '#B4612B', '#6B5CA5', '#1F6F8B', '#9A4C7A', '#4A5568'];

function Cover({ style }: { style: Hub['style'] }) {
  const c = style.tint;
  if (style.cover === 'lines') return <div aria-hidden="true" className="py-5" style={{ background: `repeating-linear-gradient(135deg, ${c}22 0 6px, transparent 6px 12px)`, borderBottom: `3px solid ${c}` }} />;
  if (style.cover === 'dots') return <div aria-hidden="true" className="py-5" style={{ backgroundImage: `radial-gradient(${c}55 1.5px, transparent 1.5px)`, backgroundSize: '10px 10px', borderBottom: `3px solid ${c}` }} />;
  if (style.cover === 'arc') return <div aria-hidden="true" className="py-5" style={{ background: `radial-gradient(circle at 85% 140%, ${c}55 0 40%, transparent 41%)`, borderBottom: `3px solid ${c}` }} />;
  return <div aria-hidden="true" className="h-2" style={{ background: c }} />;
}

/** Concept C — the same governed shell, but each Hub carries its own expressive identity. */
function ConceptC({ d }: { d: Data }) {
  const { announce } = useAnnouncer();
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="rounded-input border border-line bg-surface p-3">
        <div className="mb-1 text-caption font-semibold text-ink">Today</div>
        <Items list={[...d.today, ...d.todo].slice(0, 5)} empty="Nothing today." />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {d.hubs.map((h) => (
          <div key={h.id} className="overflow-hidden rounded-input border border-line bg-surface">
            <Cover style={h.style} />
            <div className="flex items-center gap-2 px-2 pt-2">
              <Icon name={HUB_ICON[h.template]} size={14} style={{ color: h.style.tint }} />
              <span className="truncate text-caption font-semibold text-ink">{h.name}</span>
            </div>
            <div className="flex items-center justify-between px-2 pb-2">
              <span className="text-micro text-muted">{d.count(h)} items</span>
              <button
                type="button"
                className="inline-flex min-h-control-sm items-center rounded-control px-1 text-micro font-medium text-accent hover:underline"
                aria-label={`Change ${h.name} style`}
                onClick={() => {
                  const cover = COVERS[(COVERS.indexOf(h.style.cover) + 1) % COVERS.length];
                  const tint = cover === 'none' ? TINTS[(TINTS.indexOf(h.style.tint) + 1) % TINTS.length] : h.style.tint;
                  hubsCol.update(h.id, { style: { ...h.style, cover, tint } });
                  announce(`${h.name} style changed.`, { toast: false });
                }}
              >
                Style
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="text-micro text-muted">Shell, navigation, type and status colours stay fixed; only Hub covers and tints vary.</p>
    </div>
  );
}

/**
 * Section 10: one preview comparing Concepts A, B and C over the same records
 * (P03-D01, P03-D02, P05-D05). Not three apps — every frame reads the same store.
 */
export function ConceptsPage() {
  const d = useData();
  const bp = useBreakpoint();
  const [tab, setTab] = useState<'a' | 'b' | 'c'>('a');
  const frames = {
    a: (
      <Frame key="a" id="a" title="Fully generated" subtitle="Sixth composes the whole home and can recompose it." decision="P03-D01 (test arm 1) · P03-D02" notes={['Most adaptive; layout and labels change on regeneration', 'Harder to learn and to support; terms drift (Spaces vs Hubs)', 'Accessibility must be re-checked per generation']}>
        <ConceptA d={d} />
      </Frame>
    ),
    b: (
      <Frame key="b" id="b" title="Governed shell + commands" subtitle="Fixed shell; you reshape it by telling Sixth." decision="P03-D01 (test arm 2) · P05-D02" notes={['Consistent language and navigation', 'Customization is explicit and reversible (“reset”)', 'Less expressive; relies on knowing what to ask']}>
        <ConceptB d={d} />
      </Frame>
    ),
    c: (
      <Frame key="c" id="c" title="Governed shell + expressive Hubs" subtitle="Same shell; each Hub has its own identity." decision="P03-D01 (Hubs may express individuality) · P05-D05" notes={['Consistent shell, personal feel per Hub', 'Style is bounded: covers and tints only', 'This prototype’s main build follows C']}>
        <ConceptC d={d} />
      </Frame>
    ),
  };
  return (
    <Page width="full">
      <PageHeader
        eyebrow="Prototype · section 10"
        title="Compare concepts A, B and C"
        description={`Same records, same person (${d.hubs.length} Hubs, ${d.todo.length} open tasks, ${d.today.length} today). Try equivalent tasks in each: find today’s plan, hide renewals, make a Hub feel like yours.`}
        meta={decisions(['P03-D01', 'P03-D02', 'P05-D02', 'P05-D05'])}
        actions={<SimulatedTag>Prototype comparison, not research evidence</SimulatedTag>}
      />
      {bp === 'desktop' ? (
        <div className="grid grid-cols-3 gap-5">{[frames.a, frames.b, frames.c]}</div>
      ) : (
        <div className="flex flex-col gap-4">
          <Segmented
            label="Concept"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'a', label: 'Concept A' },
              { value: 'b', label: 'Concept B' },
              { value: 'c', label: 'Concept C' },
            ]}
          />
          {frames[tab]}
        </div>
      )}
      <p className="text-xs text-muted">
        Snapshot {dayFmt.format(new Date())}. Founder testing and real participant evidence decide between concepts (P04-D08); this page only makes them comparable.
      </p>
    </Page>
  );
}

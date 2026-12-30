import { useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Avatar, Button, Checkbox, EmptyState, Grid, GridItem, Icon, Input, Page, Segmented, Select, useAnnouncer } from '@px/design-system';
import { HUB_ICON, libraryEntry, recordTypesFor, viewsFor } from '../config/library';
import { canSeeHub, editRecordAs, hubs, records, usePersonal, visibleTo } from '../data/store';
import type { LifeRecord, RecordType, ViewKind } from '../data/types';
import { HubSettings, VIEW_LABEL } from '../hub/HubSettings';
import { RecordEditor, blankRecord } from '../hub/RecordEditor';
import { TYPE_LABEL, fromLocalInput } from '../hub/recordUi';
import { AgendaView, BoardView, CalendarView, ListView, WidgetView } from '../hub/Views';
import { useMe, useVisibleHubs } from '../shell/PersonalShell';

const VIEW_ICON = { list: 'list', board: 'board', calendar: 'calendar', agenda: 'agenda', widget: 'widget' } as const;

/** Manual paths from Sixth point at a kind of Hub; open the acting member's one, or the Library to make it. */
export function HubByTemplate() {
  const { template } = useParams();
  const hubs = useVisibleHubs();
  const h = hubs.find((x) => x.template === template);
  return <Navigate to={h ? `/hubs/${h.id}` : '/library'} replace />;
}

/** One Hub, five Views over the same records (P05-D04). Switching views never copies data. */
export function HubPage() {
  const { hubId } = useParams();
  const [params, setParams] = useSearchParams();
  const me = useMe();
  const { announce } = useAnnouncer();
  const hub = usePersonal((s) => s.hubs.find((h) => h.id === hubId));
  const all = usePersonal((s) => s.records);
  const hubList = usePersonal((s) => s.hubs);
  const people = usePersonal((s) => s.members);
  const [q, setQ] = useState('');
  const [type, setType] = useState<RecordType | ''>('');
  const [showDone, setShowDone] = useState(true);
  const [who, setWho] = useState('');
  const [quick, setQuick] = useState({ title: '', type: '' as RecordType | '', date: '' });
  const [settings, setSettings] = useState(false);
  const [draft, setDraft] = useState<ReturnType<typeof blankRecord> | null>(null);

  const inHub = useMemo(() => (hub ? all.filter((r) => r.hubId === hub.id && visibleTo(me.id, r, hubList)) : []), [all, hub, me.id, hubList]);
  const items = useMemo(
    () =>
      inHub
        .filter((r) => !q || `${r.title} ${r.notes ?? ''}`.toLowerCase().includes(q.toLowerCase()))
        .filter((r) => !type || r.type === type)
        .filter((r) => showDone || !r.done)
        .filter((r) => !who || r.assigneeId === who)
        .sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9')),
    [inHub, q, type, showDone, who],
  );

  if (!hub || !canSeeHub(me.id, hub)) {
    return (
      <Page>
        <EmptyState icon="lock" title="This Hub isn’t available" body="It may have been removed, or it isn’t shared with you." action={<Link to="/today" className="font-medium text-accent underline">Back to Today</Link>} />
      </Page>
    );
  }

  const views = viewsFor(hub.capabilities);
  const view: ViewKind = views.includes(hub.view) ? hub.view : 'list';
  const types = recordTypesFor(hub.capabilities);
  const members = people.filter((m) => m.id === hub.ownerId || hub.memberIds.includes(m.id));
  const openId = params.get('record');
  const editing = openId ? (inHub.find((r) => r.id === openId) ?? null) : draft;

  const onOpen = (id: string) => setParams({ record: id });
  const onClose = () => {
    setDraft(null);
    if (openId) setParams({});
  };
  const onToggle = (r: LifeRecord, done: boolean) => {
    if (editRecordAs(me, r, { done, stage: done ? 'done' : 'todo' }) === 'held') {
      announce(`Sent to an adult to approve: ${r.title}`, { tone: 'good' });
      return;
    }
    if (r.parentId && done) {
      const sibs = all.filter((x) => x.parentId === r.parentId);
      const doneCount = sibs.filter((x) => x.done || x.id === r.id).length;
      records.update(r.parentId, { progress: Math.round((doneCount / sibs.length) * 100) });
    }
    announce(done ? `Done: ${r.title}` : `Reopened: ${r.title}`, { tone: 'good' });
  };

  const addQuick = (e: FormEvent) => {
    e.preventDefault();
    if (!quick.title.trim()) return;
    const base = blankRecord(hub, me, (quick.type || types[0] || 'task') as RecordType);
    records.create({ ...base, title: quick.title.trim(), date: fromLocalInput(quick.date) });
    announce(base.pendingApproval ? `Added: ${quick.title}. Waiting for an adult (simulated).` : `Added: ${quick.title}`, { tone: 'good' });
    setQuick({ ...quick, title: '', date: '' });
  };

  const filtered = q || type || !showDone || who;
  const View = { list: ListView, board: BoardView, calendar: CalendarView, agenda: AgendaView, widget: WidgetView }[view];

  return (
    <Page>
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-1 flex size-12 shrink-0 items-center justify-center rounded-card bg-accent-subtle">
            <Icon name={HUB_ICON[hub.template]} size={22} className="text-accent" />
          </span>
          <div>
            <p className="eyebrow">{hub.context === 'household' ? 'Household Hub' : 'Personal Hub'}</p>
            <h1 className="text-title text-ink">{hub.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-caption text-muted">
              {hub.context === 'household' ? (
                <span className="flex items-center gap-1" aria-label={`Shared with ${members.map((m) => m.name).join(', ')}`}>
                  {members.slice(0, 4).map((m) => (
                    <Avatar key={m.id} name={m.name} size={22} />
                  ))}
                  <span className="ml-1">Shared with {members.length - 1}</span>
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <Icon name="lock" size={13} /> Just you
                </span>
              )}
              <span>· {hub.capabilities.map((c) => libraryEntry(c).label).join(', ')}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button icon="plus" variant="primary" onClick={() => setDraft(blankRecord(hub, me))}>
            Add
          </Button>
          <Button icon="edit" onClick={() => setSettings(true)}>
            Hub settings
          </Button>
        </div>
      </header>

      <div className="flex flex-col gap-3">
        <div className="overflow-x-auto">
          <Segmented
            label="View"
            value={view}
            onChange={(v) => {
              hubs.update(hub.id, { view: v });
              announce(`${VIEW_LABEL[v]} view`, { toast: false });
            }}
            options={views.map((v) => ({ value: v, label: VIEW_LABEL[v], icon: VIEW_ICON[v] }))}
          />
        </div>
        <div role="search" aria-label="Filter records">
          <Grid>
            <GridItem span={{ sm: 4, md: 4, lg: 4 }}>
              <Input aria-label="Search this Hub" placeholder="Search this Hub" value={q} onChange={(e) => setQ(e.target.value)} />
            </GridItem>
            <GridItem span={{ sm: hub.capabilities.includes('assignments') ? 2 : 4, md: 2, lg: 2 }}>
              <Select aria-label="Type" value={type} onChange={(e) => setType(e.target.value as RecordType)}>
                <option value="">All types</option>
                {Array.from(new Set([...types, ...inHub.map((r) => r.type)])).map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </option>
                ))}
              </Select>
            </GridItem>
            {hub.capabilities.includes('assignments') && (
              <GridItem span={{ sm: 2, md: 2, lg: 2 }}>
                <Select aria-label="Responsible" value={who} onChange={(e) => setWho(e.target.value)}>
                  <option value="">Anyone</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name.split(' ')[0]}
                    </option>
                  ))}
                </Select>
              </GridItem>
            )}
            <GridItem span={{ sm: 4, md: 8, lg: 4 }} className="flex flex-wrap items-center gap-2">
              <Checkbox checked={showDone} onChange={setShowDone} label="Show done" />
              {filtered && (
                <Button size="sm" variant="quiet" onClick={() => { setQ(''); setType(''); setShowDone(true); setWho(''); }}>
                  Clear filters
                </Button>
              )}
            </GridItem>
          </Grid>
        </div>
      </div>

      <form onSubmit={addQuick} className="rounded-card border border-dashed border-line p-3" aria-label="Quick add">
        <Grid>
          <GridItem span={{ sm: 4, md: 8, lg: 5 }}>
            <Input aria-label="New item title" placeholder={`Add to ${hub.name}…`} value={quick.title} onChange={(e) => setQuick({ ...quick, title: e.target.value })} />
          </GridItem>
          <GridItem span={{ sm: 4, md: 3, lg: 2 }}>
            <Select aria-label="New item type" value={quick.type || types[0]} onChange={(e) => setQuick({ ...quick, type: e.target.value as RecordType })}>
              {types.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </Select>
          </GridItem>
          <GridItem span={{ sm: 4, md: 3, lg: 3 }}>
            <Input aria-label="New item date" type="datetime-local" value={quick.date} onChange={(e) => setQuick({ ...quick, date: e.target.value })} />
          </GridItem>
          <GridItem span={{ sm: 4, md: 2, lg: 2 }} className="flex items-center">
            <Button type="submit" icon="plus" className="w-full" disabled={!quick.title.trim()}>
              Add
            </Button>
          </GridItem>
        </Grid>
      </form>

      <p className="sr-only" aria-live="polite">
        {items.length} records in {VIEW_LABEL[view]} view
      </p>
      {inHub.length === 0 ? (
        <EmptyState icon="inbox" title="Nothing here yet" body="Add something above, or ask Sixth to set it up." />
      ) : items.length === 0 && view !== 'calendar' ? (
        <EmptyState icon="filter" title="No matches" body="Nothing matches these filters." action={<Button size="sm" onClick={() => { setQ(''); setType(''); setShowDone(true); setWho(''); }}>Clear filters</Button>} />
      ) : (
        <div data-testid={`view-${view}`}>
          <View hub={hub} me={me} items={items} onOpen={onOpen} onToggle={onToggle} />
        </div>
      )}

      <RecordEditor hub={hub} me={me} record={editing} onClose={onClose} />
      <HubSettings hub={hub} me={me} open={settings} onClose={() => setSettings(false)} />
    </Page>
  );
}

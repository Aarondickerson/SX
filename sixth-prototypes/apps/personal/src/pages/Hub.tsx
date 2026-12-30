import { useParams } from 'react-router-dom';
import { AgendaList, DeferredNote, Segmented, TaskList, useAnnouncer, type TaskItem } from '@px/design-system';
import { hubs, records, usePersonal, visibleTo } from '../data/store';
import type { ViewKind } from '../data/types';
import { usePersonalShell } from '../shell/PersonalShell';
import { PlaceholderPage } from './Placeholder';

const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

const VIEWS: { value: ViewKind; label: string }[] = [
  { value: 'list', label: 'List' },
  { value: 'agenda', label: 'Agenda' },
  { value: 'board', label: 'Board' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'widget', label: 'Widget' },
];

/** A Hub renders one set of records through five Views; List and Agenda are live in the foundation. */
export function HubPage() {
  const { hubId = '' } = useParams();
  const { me } = usePersonalShell();
  const { announce } = useAnnouncer();
  const hub = usePersonal((s) => s.hubs.find((h) => h.id === hubId));
  const all = usePersonal((s) => s.records);
  if (!hub) return <PlaceholderPage title="Hub not found" intro="That Hub doesn't exist in this prototype." />;

  const mine = all.filter((r) => r.hubId === hub.id && visibleTo(me.id, r));
  const tasks: TaskItem[] = mine.map((r) => ({
    id: r.id,
    title: r.title,
    done: !!r.done,
    meta: [r.type, r.date ? dayFmt.format(new Date(r.date)) : null, r.amount !== undefined ? `$${r.amount.toFixed(2)}` : null, r.private ? 'Private' : null]
      .filter(Boolean)
      .join(' · '),
  }));

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6 px-5 pb-24 pt-8 md:px-10 md:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Hub</p>
          <h1 className="mt-1 text-[32px] font-semibold tracking-[-0.03em] text-ink">{hub.name}</h1>
        </div>
        <Segmented<ViewKind>
          label="View"
          value={hub.view}
          onChange={(v) => {
            hubs.update(hub.id, { view: v });
            announce(`${hub.name} shown as ${v}`, { toast: false });
          }}
          options={VIEWS}
        />
      </header>

      {hub.view === 'list' &&
        (tasks.length ? (
          <TaskList items={tasks} onToggle={(id, done) => records.update(id, { done, stage: done ? 'done' : 'todo' })} label={`${hub.name} records`} />
        ) : (
          <p className="text-sm text-muted">Nothing here yet.</p>
        ))}
      {hub.view === 'agenda' && (
        <AgendaList
          label={`${hub.name} agenda`}
          entries={mine.filter((r) => r.date).map((r) => ({ id: r.id, title: r.title, start: r.date!, meta: r.type, tone: r.type === 'reminder' ? 'warn' : 'accent' }))}
        />
      )}
      {(hub.view === 'board' || hub.view === 'calendar' || hub.view === 'widget') && (
        <DeferredNote feature={`The ${hub.view} view`} phase="PX-01D (Personal build); List and Agenda already show the same records" />
      )}
    </div>
  );
}

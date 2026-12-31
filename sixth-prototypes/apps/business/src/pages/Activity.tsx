import { useMemo, useState } from 'react';
import { EmptyState, Input, PageHeader, Select } from '@px/design-system';
import { useBusiness } from '../data/store';
import type { ActivityKind } from '../data/types';
import { useLoad } from '../hooks/io';
import { ActivityList, KIND_META } from '../components/ActivityList';
import { LoadGate, ReadingPage } from '../components/Page';
import { ShowMore, useCapped } from '../components/ShowMore';

export function ActivityPage() {
  const s = useBusiness((x) => x);
  const { phase, retry } = useLoad('activity');
  const [kind, setKind] = useState<'' | ActivityKind>('');
  const [actor, setActor] = useState('');
  const [q, setQ] = useState('');
  const actors = useMemo(() => [...new Set(s.activity.map((a) => a.actor))].sort(), [s.activity]);
  const nameOf = (id?: string) => s.customers.find((c) => c.id === id)?.name;
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return s.activity
      .filter((a) => !kind || a.kind === kind)
      .filter((a) => !actor || a.actor === actor)
      .filter((a) => !n || a.text.toLowerCase().includes(n) || (nameOf(a.customerId) ?? '').toLowerCase().includes(n))
      .sort((a, b) => b.at.localeCompare(a.at));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.activity, kind, actor, q]);
  const cap = useCapped(rows, 25, `${kind}|${actor}|${q}`);
  const filtering = !!(kind || actor || q.trim());

  return (
    <ReadingPage>
      <PageHeader title="History & activity" description="Every change in this workspace, by staff and by Sixth. Entries can't be edited or deleted." />
      <div className="flex flex-wrap gap-3">
        <div className="min-w-[200px] flex-1">
          <Input aria-label="Search activity" placeholder="Search activity" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select aria-label="Filter by type" value={kind} onChange={(e) => setKind(e.target.value as ActivityKind | '')} className="w-[170px]">
          <option value="">All types</option>
          {Object.entries(KIND_META).map(([k, m]) => (
            <option key={k} value={k}>
              {m.label}
            </option>
          ))}
        </Select>
        <Select aria-label="Filter by person" value={actor} onChange={(e) => setActor(e.target.value)} className="w-[200px]">
          <option value="">Everyone</option>
          {actors.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </Select>
      </div>
      <LoadGate phase={phase} retry={retry} label="activity" rows={6}>
        {rows.length ? (
          <>
            <ActivityList items={cap.visible} label="Workspace activity" nameOf={nameOf} />
            <ShowMore cap={cap} noun="entries" />
          </>
        ) : filtering ? (
          <EmptyState icon="search" title="No matching activity" body="Clear a filter to see more." />
        ) : (
          <EmptyState icon="search" title="No activity yet" body="Changes by staff and by Sixth appear here as they happen." />
        )}
      </LoadGate>
    </ReadingPage>
  );
}

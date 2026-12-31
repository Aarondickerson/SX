import { useMemo, useState } from 'react';
import { Card, Button, Page, PageHeader, Segmented, SimulatedTag } from '@px/design-system';
import { useBusiness } from '../data/store';
import { completedByDay, computeMetrics } from '../domain/metrics';
import { useLoad } from '../hooks/io';
import { useShell } from '../shell/BusinessShell';
import { LoadGate, fmtTime } from '../components/Page';

const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric' });

export function ReportsPage() {
  const s = useBusiness((x) => x);
  const { phase, retry } = useLoad('reports');
  const { askSixth, sixthEnabled } = useShell();
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [asOf, setAsOf] = useState(() => new Date());
  const metrics = useMemo(() => computeMetrics(s, asOf.getTime()), [s, asOf]);
  const series = useMemo(() => completedByDay(s, 7, asOf), [s, asOf]);
  const max = Math.max(1, ...series.map((p) => p.count));

  return (
    <Page>
      <PageHeader
        title="Basic reports"
        description={`Computed from this workspace at ${fmtTime.format(asOf)}. Unknown is shown as unknown, never as zero.`}
        actions={
          <>
            <Button icon="refresh" onClick={() => setAsOf(new Date())}>
              Recompute
            </Button>
            {sixthEnabled && (
              <Button icon="sparkle" onClick={() => askSixth('Summarize the week')}>
                Summarize with Sixth
              </Button>
            )}
          </>
        }
      />
      <LoadGate phase={phase} retry={retry} label="reports" rows={6}>
        <ul role="list" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((m) => (
            <li key={m.id} className="flex">
              <Card as="div" className="flex-1 gap-1">
                <span className="text-caption text-ink-strong">{m.label}</span>
                {m.value.kind === 'number' ? (
                  <span className="font-mono text-h2 font-semibold text-ink tabular">
                    {m.value.value}
                    {m.value.unit && <span className="ml-0.5 text-body text-muted">{m.value.unit}</span>}
                  </span>
                ) : (
                  <span className="text-h3 text-muted">
                    Unknown<span className="sr-only">: {m.value.why}</span>
                  </span>
                )}
                {m.value.kind === 'unknown' && <span className="text-caption text-ink-strong">{m.value.why}</span>}
                <details className="text-caption text-muted">
                  <summary className="min-h-7 cursor-pointer select-none">Definition and source</summary>
                  <p className="mt-1">{m.definition}</p>
                  <p className="mt-1 flex items-center gap-2">
                    Source: {m.source} {m.simulated && <SimulatedTag />}
                  </p>
                </details>
              </Card>
            </li>
          ))}
        </ul>

        <section aria-labelledby="trend">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="trend" className="text-h3 text-ink">
              Follow-ups completed per day
            </h2>
            <Segmented
              label="Show as"
              value={view}
              onChange={setView}
              options={[
                { value: 'chart', label: 'Chart' },
                { value: 'table', label: 'Table' },
              ]}
            />
          </div>
          {view === 'chart' ? (
            <div aria-hidden className="mt-4 flex h-40 items-end gap-2 border-b border-line">
              {series.map((p) => (
                <div key={p.day.toISOString()} className="flex flex-1 flex-col items-center gap-1">
                  <span className="font-mono text-micro text-muted tabular">{p.count}</span>
                  <div className="w-full max-w-[44px] rounded-t-[4px] bg-accent-solid" style={{ height: `${(p.count / max) * 110}px`, minHeight: p.count ? 4 : 1 }} />
                </div>
              ))}
            </div>
          ) : null}
          {view === 'chart' && (
            <div aria-hidden className="mt-1 flex gap-2">
              {series.map((p) => (
                <span key={p.day.toISOString()} className="flex-1 text-center text-micro text-muted">
                  {dayFmt.format(p.day)}
                </span>
              ))}
            </div>
          )}
          <table className={view === 'chart' ? 'sr-only' : 'mt-4 w-full max-w-md text-body'}>
            <caption className="sr-only">Follow-ups completed per day, last 7 days</caption>
            <thead>
              <tr className="border-b border-line text-left text-caption text-muted">
                <th className="py-1.5 font-medium">Day</th>
                <th className="py-1.5 text-right font-medium">Completed</th>
              </tr>
            </thead>
            <tbody>
              {series.map((p) => (
                <tr key={p.day.toISOString()} className="border-b border-line">
                  <td className="py-1.5">{dayFmt.format(p.day)}</td>
                  <td className="py-1.5 text-right font-mono tabular">{p.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </LoadGate>
    </Page>
  );
}

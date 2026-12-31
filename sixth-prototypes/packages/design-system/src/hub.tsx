import { useMemo, type ReactNode } from 'react';
import { Board, DataTable, accentStyle } from './components';
import { validateComposition, type ComponentSpec, type CompositionRegistry, type HubBlock, type ValidatedComposition } from './composition';
import { Button, Status } from './primitives';
import { useTheme } from './theme';
import { Card, DensityProvider, Grid, GridItem, Page, PageHeader, Section } from './layout';

/** Generic row every registered Hub dataset resolves to. Hosts map their own records onto it. */
export interface HubRow {
  id: string;
  title: string;
  meta?: string;
  group?: string;
  status?: 'good' | 'warn' | 'bad' | 'neutral';
  value?: number;
}

export type HubDatasets = Record<string, HubRow[]>;

/** The components a Hub may use. Sixth picks from these; it never adds one. */
export const HUB_COMPONENTS: ComponentSpec[] = [
  {
    kind: 'metric',
    label: 'Metric',
    description: 'One number with a label and an optional comparison line.',
    props: { label: { type: 'string', max: 40, required: true }, dataset: { type: 'dataset', required: true }, caption: { type: 'string', max: 60 } },
    minSpan: { sm: 2, md: 2, lg: 3 },
  },
  {
    kind: 'note',
    label: 'Note',
    description: 'A short block of plain text.',
    props: { title: { type: 'string', max: 60 }, body: { type: 'string', max: 280, required: true } },
    minSpan: { sm: 4, md: 2, lg: 3 },
  },
  {
    kind: 'list',
    label: 'List',
    description: 'Rows from a dataset, newest first.',
    props: { title: { type: 'string', max: 60, required: true }, dataset: { type: 'dataset', required: true }, limit: { type: 'number', min: 1, max: 12 } },
    minSpan: { sm: 4, md: 3, lg: 4 },
  },
  {
    kind: 'table',
    label: 'Table',
    description: 'A dataset as an accessible table.',
    props: { title: { type: 'string', max: 60, required: true }, dataset: { type: 'dataset', required: true } },
    minSpan: { sm: 4, md: 4, lg: 6 },
  },
  {
    kind: 'board',
    label: 'Board',
    description: 'A dataset grouped into columns by its group field.',
    props: { title: { type: 'string', max: 60, required: true }, dataset: { type: 'dataset', required: true } },
    minSpan: { sm: 4, md: 6, lg: 8 },
  },
  {
    kind: 'action',
    label: 'Capability action',
    description: 'A button that asks Sixth to prepare a registered capability. Always goes through review.',
    props: { label: { type: 'string', max: 40, required: true }, hint: { type: 'string', max: 120 } },
    minSpan: { sm: 2, md: 2, lg: 3 },
    acceptsCapability: true,
  },
];

const sum = (rows: HubRow[]) => rows.reduce((n, r) => n + (r.value ?? 0), 0);

function renderBlock(b: HubBlock, data: HubDatasets, cardTitle: 'h3' | 'h4', onAction?: (capability: string, block: HubBlock) => void): ReactNode {
  const p = (b.props ?? {}) as Record<string, string | number | undefined>;
  const rows = typeof p.dataset === 'string' ? data[p.dataset] ?? [] : [];
  switch (b.component) {
    case 'metric':
      return (
        <Card as="article" label={String(p.label)}>
          <div className="text-caption text-muted">{p.label}</div>
          <div className="text-h2 tabular text-ink">{sum(rows).toLocaleString()}</div>
          {p.caption && <div className="text-caption text-muted">{p.caption}</div>}
        </Card>
      );
    case 'note':
      return (
        <Card title={p.title as string | undefined} titleAs={cardTitle}>
          <p className="text-body text-ink-strong">{p.body}</p>
        </Card>
      );
    case 'list': {
      const limit = typeof p.limit === 'number' ? p.limit : 6;
      return (
        <Card title={String(p.title)} titleAs={cardTitle}>
          {rows.length === 0 ? (
            <p className="text-caption text-muted">Nothing here yet.</p>
          ) : (
            <ul role="list" className="flex flex-col">
              {rows.slice(0, limit).map((r) => (
                <li key={r.id} className="flex min-h-row items-center justify-between gap-3 border-b border-line last:border-0">
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-ink">{r.title}</span>
                    {r.meta && <span className="block truncate text-caption text-muted">{r.meta}</span>}
                  </span>
                  {r.status && <Status tone={r.status}>{r.status === 'good' ? 'On track' : r.status === 'warn' ? 'Due soon' : r.status === 'bad' ? 'Overdue' : 'Open'}</Status>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      );
    }
    case 'table':
      return (
        <Card title={String(p.title)} titleAs={cardTitle}>
          <DataTable
            caption={String(p.title)}
            rows={rows}
            rowKey={(r) => r.id}
            columns={[
              { key: 'title', header: 'Name', cell: (r) => r.title },
              { key: 'meta', header: 'Detail', cell: (r) => r.meta ?? '—', priority: 'secondary' },
              { key: 'value', header: 'Amount', cell: (r) => (r.value ?? 0).toLocaleString(), align: 'end' },
            ]}
          />
        </Card>
      );
    case 'board': {
      const groups = [...new Set(rows.map((r) => r.group ?? 'Other'))];
      return (
        <Card title={String(p.title)} titleAs={cardTitle}>
          <Board
            label={String(p.title)}
            itemKey={(r) => r.id}
            columns={groups.map((g) => ({ key: g, title: g, items: rows.filter((r) => (r.group ?? 'Other') === g) }))}
            renderItem={(r) => (
              <div className="rounded-control border border-line bg-surface p-3 text-sm text-ink">
                {r.title}
                {r.meta && <div className="text-caption text-muted">{r.meta}</div>}
              </div>
            )}
          />
        </Card>
      );
    }
    case 'action':
      return (
        <Card tone="sixth" title={String(p.label)} titleAs={cardTitle}>
          {p.hint && <p className="text-caption text-muted">{p.hint}</p>}
          <div>
            <Button variant="secondary" onClick={() => b.capability && onAction?.(b.capability, b)}>
              Ask Sixth to prepare
            </Button>
          </div>
        </Card>
      );
    default:
      return null;
  }
}

/**
 * Renders a validated Hub composition. Only `ValidatedComposition` is accepted,
 * so an unchecked proposal cannot reach the screen. Layout, landmarks, focus
 * order and responsive behaviour all come from the design system, never from
 * the composition.
 */
export function HubRenderer({
  composition,
  datasets,
  registry,
  onAction,
  headingLevel = 2,
}: {
  composition: ValidatedComposition;
  datasets: HubDatasets;
  registry: CompositionRegistry;
  onAction?: (capability: string, block: HubBlock) => void;
  /** 2 (default) when the Hub sits inside a page that has its own h1; 1 when the Hub is the page. */
  headingLevel?: 1 | 2;
}) {
  const { resolved } = useTheme();
  // The type brand only holds at compile time; a cast or parsed JSON could skip it.
  const check = useMemo(() => validateComposition(composition, registry), [composition, registry]);
  if (!check.ok) {
    return (
      <div role="alert" className="rounded-card border border-line bg-surface p-card text-body text-ink">
        <p className="font-semibold">This Hub can't be shown.</p>
        <p className="text-caption text-muted">It no longer passes Hub governance ({check.errors.length} {check.errors.length === 1 ? 'problem' : 'problems'}). Nothing from it was rendered.</p>
      </div>
    );
  }
  const hub = check.value;
  const accent = hub.accent ? registry.accents[hub.accent] : undefined;
  const one = headingLevel === 1;
  return (
    <DensityProvider density={hub.density ?? 'comfortable'}>
      <div style={accentStyle(accent, resolved)} data-hub={hub.id}>
        <Page width="full" label={hub.title}>
          <PageHeader eyebrow="Composed by Sixth" title={hub.title} description={hub.description} titleAs={one ? 'h1' : 'h2'} />
          {hub.sections.map((s) => (
            <Section key={s.id} id={`${hub.id}-${s.id}`} title={s.title} headingAs={one ? 'h2' : 'h3'}>
              <Grid>
                {s.blocks.map((b) => (
                  <GridItem key={b.id} span={b.span}>
                    {renderBlock(b, datasets, one ? 'h3' : 'h4', onAction)}
                  </GridItem>
                ))}
              </Grid>
            </Section>
          ))}
        </Page>
      </div>
    </DensityProvider>
  );
}

import { useMemo, useState } from 'react';
import { Card, Grid, GridItem, HubRenderer, Page, PageHeader, Section, Segmented, SimulatedTag, Status, validateComposition, type CompositionError } from '@px/design-system';
import { BUSINESS_HUB, DATASETS, PERSONAL_HUB, REGISTRY, REJECTED_HUB } from '../lab-data';

const CATEGORY_LABEL: Record<string, string> = {
  accessibility: 'Accessibility',
  navigation: 'Navigation',
  responsive: 'Responsive behaviour',
  interaction: 'Interaction pattern',
  security: 'Security',
  styling: 'Raw styling',
};

function Rejections({ errors }: { errors: CompositionError[] }) {
  return (
    <div role="alert" aria-label="Composition rejected" className="flex flex-col gap-micro rounded-card border border-bad bg-surface p-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-card-title text-ink">Rejected: Sixth cannot ship this Hub</h3>
        <Status tone="bad">{errors.length} problems</Status>
      </div>
      <p className="text-caption text-muted">Nothing was rendered. Each problem names the rule it broke.</p>
      <ul role="list" className="flex flex-col">
        {errors.map((e) => (
          <li key={`${e.path}-${e.code}`} className="flex flex-col gap-1 border-b border-line py-2 last:border-0">
            <span className="flex flex-wrap items-center gap-2">
              <code className="font-mono text-micro text-ink">{e.path}</code>
              <span className="font-mono text-micro text-bad-text">{e.code}</span>
              {e.category && <Status tone="warn">{CATEGORY_LABEL[e.category]}</Status>}
            </span>
            <span className="text-caption text-ink-strong">{e.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Hubs() {
  const [which, setWhich] = useState<'business' | 'personal'>('business');
  const source = which === 'business' ? BUSINESS_HUB : PERSONAL_HUB;
  const result = useMemo(() => validateComposition(source, REGISTRY), [source]);
  const rejected = useMemo(() => validateComposition(REJECTED_HUB, REGISTRY), []);

  return (
    <Page width="full">
      <PageHeader
        eyebrow="Sixth"
        title="Sixth-composed Hubs"
        description="Sixth proposes a Hub as data. It is validated against the registry, then rendered with the design system’s own layout, landmarks and behaviour."
        actions={<Segmented label="Example Hub" value={which} onChange={setWhich} options={[{ value: 'business', label: 'Business' }, { value: 'personal', label: 'Personal' }]} />}
      />
      <Section title="Accepted composition" actions={<><Status tone="good">Valid</Status><SimulatedTag>Synthetic data</SimulatedTag></>}>
        <div data-testid="hub-accepted" className="overflow-hidden rounded-card border border-line">
          {result.ok ? <HubRenderer composition={result.value} datasets={DATASETS} registry={REGISTRY} /> : <Rejections errors={result.errors} />}
        </div>
      </Section>
      <Section title="Rejected composition" description="An attempt to add an unregistered component, a raw colour, its own nav, a mobile-hiding rule, an aria override, a skipped confirmation and an unregistered capability.">
        <Grid>
          <GridItem span={{ md: 8, lg: 7 }}>
            <div data-testid="hub-rejected">{rejected.ok ? <p>Unexpectedly valid.</p> : <Rejections errors={rejected.errors} />}</div>
          </GridItem>
          <GridItem span={{ md: 8, lg: 5 }}>
            <Card title="What Sixth proposed" eyebrow="Composition JSON">
              <pre className="max-h-96 overflow-auto rounded-control bg-elevated p-3 font-mono text-micro text-ink-strong">{JSON.stringify(REJECTED_HUB, null, 2)}</pre>
            </Card>
          </GridItem>
        </Grid>
      </Section>
      <Section title="Registry" description="The only parts a Hub can use.">
        <Grid>
          <GridItem span={{ md: 4, lg: 4 }}>
            <Card title="Components">
              <ul role="list" className="text-caption text-ink-strong">
                {REGISTRY.components.map((c) => (
                  <li key={c.kind}>
                    <span className="font-mono text-micro">{c.kind}</span> — {c.description}
                  </li>
                ))}
              </ul>
            </Card>
          </GridItem>
          <GridItem span={{ md: 4, lg: 4 }}>
            <Card title="Capabilities and views">
              <p className="font-mono text-micro text-ink-strong">{REGISTRY.capabilities.join(' · ')}</p>
              <p className="font-mono text-micro text-muted">{REGISTRY.views.join(' · ')}</p>
            </Card>
          </GridItem>
          <GridItem span={{ md: 8, lg: 4 }}>
            <Card title="Tokens">
              <p className="text-caption text-ink-strong">Accents: {Object.keys(REGISTRY.accents).join(', ')}. Density: compact, comfortable, spacious.</p>
            </Card>
          </GridItem>
        </Grid>
      </Section>
    </Page>
  );
}

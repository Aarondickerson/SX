import { useMemo, useState } from 'react';
import { Button, Card, Field, Grid, GridItem, HubRenderer, Page, PageHeader, Section, Segmented, SimulatedTag, Status, Textarea, validateComposition, type CompositionError, type CompositionResult } from '@px/design-system';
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
        <Status tone="bad">{errors.length} {errors.length === 1 ? 'problem' : 'problems'}</Status>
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

const CUSTOM_START = JSON.stringify(
  {
    version: 1,
    id: 'my-hub',
    title: 'Jobs this week',
    sections: [{ id: 'pipeline', title: 'Pipeline', blocks: [{ id: 'jobs', component: 'board', span: { lg: 8 }, props: { title: 'Jobs', dataset: 'jobs-by-stage' } }] }],
  },
  null,
  2,
);

type Checked = { kind: 'parse'; message: string } | { kind: 'result'; result: CompositionResult };

function check(text: string): Checked {
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch (e) {
    return { kind: 'parse', message: e instanceof Error ? e.message : 'Not valid JSON.' };
  }
  return { kind: 'result', result: validateComposition(input, REGISTRY) };
}

function CustomComposition() {
  const [text, setText] = useState(CUSTOM_START);
  const [checked, setChecked] = useState<Checked>(() => check(CUSTOM_START));
  return (
    <Grid>
      <GridItem span={{ md: 8, lg: 5 }}>
        <form
          className="flex flex-col gap-component"
          onSubmit={(e) => {
            e.preventDefault();
            setChecked(check(text));
          }}
        >
          <Field label="Composition JSON" hint={`Datasets: ${REGISTRY.datasets.join(', ')}. Components: ${REGISTRY.components.map((c) => c.kind).join(', ')}.`}>
            {(p) => <Textarea {...p} rows={16} spellCheck={false} className="font-mono text-micro" value={text} onChange={(e) => setText(e.target.value)} />}
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Check with governance</Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setText(CUSTOM_START);
                setChecked(check(CUSTOM_START));
              }}
            >
              Reset
            </Button>
          </div>
        </form>
      </GridItem>
      <GridItem span={{ md: 8, lg: 7 }}>
        <div data-testid="hub-custom" aria-live="polite">
          {checked.kind === 'parse' ? (
            <div role="alert" className="rounded-card border border-bad bg-surface p-card text-caption text-ink-strong">
              Not valid JSON: {checked.message}
            </div>
          ) : checked.result.ok ? (
            <div className="flex flex-col gap-micro">
              <span>
                <Status tone="good">Valid: rendered below</Status>
              </span>
              <div className="overflow-hidden rounded-card border border-line">
                <HubRenderer composition={checked.result.value} datasets={DATASETS} registry={REGISTRY} />
              </div>
            </div>
          ) : (
            <Rejections errors={checked.result.errors} />
          )}
        </div>
      </GridItem>
    </Grid>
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
              <pre tabIndex={0} aria-label="Rejected composition JSON" className="max-h-96 overflow-auto rounded-control bg-elevated p-3 font-mono text-micro text-ink-strong">{JSON.stringify(REJECTED_HUB, null, 2)}</pre>
            </Card>
          </GridItem>
        </Grid>
      </Section>
      <Section title="Try a composition" description="Edit the JSON and check it. The same governance runs here as on every Sixth proposal; only a composition that passes is rendered.">
        <CustomComposition />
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

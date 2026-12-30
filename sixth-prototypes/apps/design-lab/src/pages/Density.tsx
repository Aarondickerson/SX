import { useState } from 'react';
import { Button, Card, DENSITIES, DENSITY_USE, DensityProvider, Field, FilterChips, Grid, GridItem, Input, Page, PageHeader, Status, type Density } from '@px/design-system';

const LABEL: Record<Density, string> = { compact: 'Compact', comfortable: 'Comfortable', spacious: 'Spacious' };

/** The same shared Card, unchanged, under each density. Only tokens differ. */
function FollowUpCard() {
  const [f, setF] = useState<'all' | 'due'>('all');
  return (
    <Card title="Customer follow-up" eyebrow="Shared Card" footer={<><Button size="sm">Save</Button><Button size="sm" variant="quiet">Cancel</Button></>}>
      <FilterChips label="Show" value={f} onChange={setF} options={[{ value: 'all', label: 'All', count: 3 }, { value: 'due', label: 'Due', count: 1 }]} />
      <ul role="list" className="flex flex-col">
        {[
          ['Oak Lane', 'good', 'On track'],
          ['Mill Court', 'warn', 'Due soon'],
          ['Harbour Rd', 'bad', 'Overdue'],
        ].map(([name, tone, label]) => (
          <li key={name} className="flex min-h-row items-center justify-between gap-3 border-b border-line last:border-0">
            <span className="text-sm text-ink">{name}</span>
            <Status tone={tone as 'good' | 'warn' | 'bad'}>{label}</Status>
          </li>
        ))}
      </ul>
      <Field label="Next step">{(p) => <Input {...p} defaultValue="Call back Tuesday" />}</Field>
    </Card>
  );
}

export function DensityPage() {
  return (
    <Page>
      <PageHeader
        eyebrow="Foundation"
        title="Density modes"
        description="One component, three governed densities. Controls, card padding, gaps and row height come from tokens; nothing in the component changes."
      />
      <Grid label="Density comparison">
        {DENSITIES.map((d) => (
          <GridItem key={d} span={{ md: 8, lg: 4 }}>
            <section aria-label={`${LABEL[d]} density`} data-testid={`density-${d}`} className="flex flex-col gap-micro">
              <h2 className="text-h3 text-ink">{LABEL[d]}</h2>
              <p className="text-caption text-muted">{DENSITY_USE[d]}</p>
              <DensityProvider density={d}>
                <FollowUpCard />
              </DensityProvider>
            </section>
          </GridItem>
        ))}
      </Grid>
    </Page>
  );
}

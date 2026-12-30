import { DeferredNote, Page, PageHeader } from '@px/design-system';

/** Placeholder for areas the Personal builder fills in next (PX-01D). Each says what it will hold. */
export function PlaceholderPage({ title, intro, phase = 'PX-01D (Personal build)' }: { title: string; intro: string; phase?: string }) {
  return (
    <Page width="reading">
      <PageHeader title={title} description={intro} />
      <DeferredNote feature={title} phase={phase} />
    </Page>
  );
}

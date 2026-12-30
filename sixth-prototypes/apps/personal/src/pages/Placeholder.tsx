import { DeferredNote } from '@px/design-system';

/** Placeholder for areas the Personal builder fills in next (PX-01D). Each says what it will hold. */
export function PlaceholderPage({ title, intro, phase = 'PX-01D (Personal build)' }: { title: string; intro: string; phase?: string }) {
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-4 px-5 pb-24 pt-8 md:px-10 md:pt-12">
      <h1 className="text-[32px] font-semibold tracking-[-0.03em] text-ink">{title}</h1>
      <p className="max-w-prose text-[15px] text-ink-strong">{intro}</p>
      <DeferredNote feature={title} phase={phase} />
    </div>
  );
}

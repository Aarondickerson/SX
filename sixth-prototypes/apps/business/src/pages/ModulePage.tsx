import { DeferredNote, SimulatedTag } from '@px/design-system';

/**
 * Placeholder for modules the Business builder fills in next (PX-01C). Every
 * one names what it will hold, so nothing looks finished when it isn't.
 */
export function ModulePage({ title, intro, phase = 'PX-01C (Business build)', deferred }: { title: string; intro: string; phase?: string; deferred?: boolean }) {
  return (
    <div className="mx-auto flex max-w-[880px] flex-col gap-4 px-5 py-7 md:px-8">
      <div className="flex items-center gap-3">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-ink">{title}</h1>
        {deferred && <SimulatedTag>Out of slice</SimulatedTag>}
      </div>
      <p className="max-w-prose text-sm text-ink-strong">{intro}</p>
      <DeferredNote feature={title} phase={deferred ? 'a later phase; it is outside the PX-01 Business slice' : phase} />
    </div>
  );
}

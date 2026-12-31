import type { ReactNode } from 'react';

/** Business section heading on the type scale (H3, 20 px). The shared SectionHeading is 17 px, off the scale. */
export function SectionTitle({ title, eyebrow, action, id }: { title: string; eyebrow?: string; action?: ReactNode; id?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
        <h2 id={id} className="text-h3 text-ink">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

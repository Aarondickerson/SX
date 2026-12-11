import type { ReactNode } from 'react';
import { Page, PageHeader } from '@/components/PageHeader';
import { Card } from '@/components/ui/primitives';
import { Icon, type IconName } from '@/components/icons';

export function ModuleStub({
  icon,
  title,
  subtitle,
  priority,
  bullets,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  priority: string;
  bullets: ReactNode[];
}) {
  const IconCmp = Icon[icon];
  return (
    <Page className="max-w-[820px]">
      <PageHeader eyebrow={priority} title={title} subtitle={subtitle} />
      <Card className="p-8">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-plum-dim text-plum-bright">
          <IconCmp size={26} />
        </div>
        <h2 className="font-display text-xl font-bold text-ink-pri">Planned capability</h2>
        <p className="mt-1.5 max-w-lg text-sm text-ink-sec">
          This module is scaffolded in the app shell and routing. The P0 vertical slice (identity, patients,
          inquiries, pipeline, tasks, home) is fully interactive — this surface comes online in the roadmap.
        </p>
        <ul className="mt-5 flex flex-col gap-2.5">
          {bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-ink-pri">
              <Icon.check size={16} className="mt-0.5 shrink-0 text-plum-bright" />
              {b}
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}

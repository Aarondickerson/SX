import type { ReactNode } from 'react';
import { cn } from '@px/design-system';

export function Page({ children, wide, className }: { children: ReactNode; wide?: boolean; className?: string }) {
  return <div className={cn('mx-auto flex flex-col gap-8 px-5 pb-28 pt-8 md:px-10 md:pt-10', wide ? 'max-w-[1160px]' : 'max-w-[880px]', className)}>{children}</div>;
}

export function PageHeader({ title, eyebrow, intro, actions, decisions }: { title: ReactNode; eyebrow?: string; intro?: ReactNode; actions?: ReactNode; decisions?: string[] }) {
  return (
    <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-1 text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink md:text-[34px]">{title}</h1>
        {intro && <p className="mt-2 max-w-prose text-[15px] text-ink-strong">{intro}</p>}
        {decisions && decisions.length > 0 && <p className="mt-1 font-mono text-[11px] text-muted">Decisions: {decisions.join(' · ')}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <section aria-label={label} className={cn('rounded-card border border-line bg-surface p-4 md:p-5', className)}>
      {children}
    </section>
  );
}

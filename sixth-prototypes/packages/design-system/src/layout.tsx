import { createContext, useCallback, useContext, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from './cn';
import { Icon, type IconName } from './icons';

/* ─── Density (SX-DS-01 §5) ──────────────────────────────────────────────── */

export type Density = 'compact' | 'comfortable' | 'spacious';
export const DENSITIES: readonly Density[] = ['compact', 'comfortable', 'spacious'];

/** Where each mode belongs, per the directive. Hubs may pick one; they may not invent another. */
export const DENSITY_USE: Record<Density, string> = {
  compact: 'Operational and admin views: tables, queues, configuration.',
  comfortable: 'Personal and general views: Today, records, planning.',
  spacious: 'Onboarding and focused tasks: first run, one decision at a time.',
};

const DensityContext = createContext<Density | null>(null);

/**
 * Sets the density for everything inside it. The tokens do the work: controls,
 * card padding, gaps, row height and page title size all read CSS variables
 * that change under `[data-density]`. Nesting is allowed; the nearest wins.
 */
export function DensityProvider({ density, children, className, as: As = 'div' }: { density: Density; children: ReactNode; className?: string; as?: ElementType }) {
  return (
    <DensityContext.Provider value={density}>
      <As data-density={density} className={className}>
        {children}
      </As>
    </DensityContext.Provider>
  );
}

/** The current density, or null outside any provider (legacy defaults apply). */
export function useDensity(): Density | null {
  return useContext(DensityContext);
}

/* ─── Page and alignment anchors (§4) ────────────────────────────────────── */

export type PageWidth = 'content' | 'reading' | 'full';

/**
 * The page column. Margins, section rhythm and maximum width come from tokens,
 * so every page in both apps starts its content on the same left edge.
 */
export function Page({ children, width = 'content', className, label }: { children: ReactNode; width?: PageWidth; className?: string; label?: string }) {
  return (
    <div
      data-anchor="page"
      aria-label={label}
      className={cn(
        'mx-auto flex w-full min-w-0 flex-col gap-section px-page pb-24 pt-section',
        width === 'content' && 'max-w-content',
        width === 'reading' && 'max-w-reading',
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Page header anchor: eyebrow, title, description on the start edge; actions
 * on the end edge, aligned to the title's last line. An optional tab row sits
 * inside the header so header, tabs and content share one left edge, and the
 * whole block sits one structural gap (40 px comfortable) above the content.
 */
export function PageHeader({ title, eyebrow, description, actions, meta, tabs }: { title: ReactNode; eyebrow?: ReactNode; description?: ReactNode; actions?: ReactNode; meta?: ReactNode; tabs?: ReactNode }) {
  return (
    <header data-anchor="page-header" className="flex min-w-0 flex-col gap-component">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-component">
        <div className="min-w-0">
          {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
          <h1 className="text-title text-ink">{title}</h1>
          {description && <p className="mt-2 max-w-prose text-body text-ink-strong">{description}</p>}
          {meta && <div className="mt-2 text-caption text-muted">{meta}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {tabs && <div data-anchor="page-tabs">{tabs}</div>}
    </header>
  );
}

/** Section anchor: heading row (title start, action end), then content at the component gap. */
export function Section({
  title,
  eyebrow,
  description,
  actions,
  children,
  id,
  className,
}: {
  title?: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section data-anchor="section" aria-labelledby={title ? headingId : undefined} className={cn('flex min-w-0 flex-col gap-component', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
            {title && (
              <h2 id={headingId} className="text-h3 text-ink">
                {title}
              </h2>
            )}
            {description && <p className="mt-1 max-w-prose text-caption text-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * Toolbar anchor: filters and search on the start edge, view switch and
 * primary action on the end edge, every control at the density's height.
 * A labelled group, not role="toolbar", because its children keep their own
 * Tab stops.
 */
export function Toolbar({ label, start, end, className }: { label: string; start?: ReactNode; end?: ReactNode; className?: string }) {
  return (
    <div role="group" aria-label={label} data-anchor="toolbar" className={cn('flex min-h-control flex-wrap items-center justify-between gap-3', className)}>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{start}</div>
      {end && <div className="flex flex-wrap items-center gap-2">{end}</div>}
    </div>
  );
}

/* ─── Grid (§3): 12 desktop / 8 tablet / 4 mobile, container-aware ───────── */

export interface Span {
  /** Columns of 4 (container under 600 px). */
  sm?: number;
  /** Columns of 8 (600–959 px). */
  md?: number;
  /** Columns of 12 (960 px and wider). */
  lg?: number;
}

const clamp = (n: number | undefined, max: number, fallback: number) => Math.max(1, Math.min(max, Math.round(n ?? fallback)));

/** Resolves a span to whole columns, never wider than the tier's column count. */
export function resolveSpan(span: Span = {}): Required<Span> {
  const lg = clamp(span.lg, 12, 12);
  const md = clamp(span.md, 8, Math.ceil((lg / 12) * 8));
  const sm = clamp(span.sm, 4, 4);
  return { sm, md, lg };
}

/**
 * Responsive grid. Columns follow the grid's own width (container queries), so
 * opening the Sixth panel or expanding the nav reflows content the same way a
 * narrower window would. Standard content never uses absolute positioning.
 */
export function Grid({ children, className, label, as: As = 'div' }: { children: ReactNode; className?: string; label?: string; as?: ElementType }) {
  return (
    <div className="sx-container">
      <As data-grid="" aria-label={label} className={cn('sx-grid', className)}>
        {children}
      </As>
    </div>
  );
}

export function GridItem({ span, children, className, as: As = 'div' }: { span?: Span; children: ReactNode; className?: string; as?: ElementType }) {
  const s = resolveSpan(span);
  const style = { '--sx-span-sm': s.sm, '--sx-span-md': s.md, '--sx-span-lg': s.lg } as CSSProperties;
  return (
    <As className={cn('sx-col', className)} style={style}>
      {children}
    </As>
  );
}

export function Stack({ children, gap = 'component', className }: { children: ReactNode; gap?: 'component' | 'section' | 'icon-label'; className?: string }) {
  return <div className={cn('flex min-w-0 flex-col', gap === 'component' && 'gap-component', gap === 'section' && 'gap-section', gap === 'icon-label' && 'gap-icon-label', className)}>{children}</div>;
}

/** Wrapping row of controls or chips; never overflows its container. */
export function Cluster({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div role={label ? 'group' : undefined} aria-label={label} className={cn('flex min-w-0 flex-wrap items-center gap-2', className)}>
      {children}
    </div>
  );
}

/* ─── Card / widget (§6) ─────────────────────────────────────────────────── */

/**
 * The one card. Padding follows density; `tone="sixth"` marks content Sixth
 * prepared. Replaces Personal's `ui/Page.tsx` Card and the ad-hoc Surface +
 * padding combinations in both apps.
 */
export function Card({
  title,
  eyebrow,
  actions,
  footer,
  children,
  tone = 'default',
  label,
  className,
  as: As = 'section',
}: {
  title?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  tone?: 'default' | 'sixth';
  label?: string;
  className?: string;
  as?: 'section' | 'article' | 'div';
}) {
  return (
    <As
      aria-label={label}
      data-tone={tone}
      className={cn('flex min-w-0 flex-col gap-micro rounded-card border p-card', tone === 'sixth' ? 'border-ai-border bg-ai-surface' : 'border-line bg-surface', className)}
    >
      {(title || eyebrow || actions) && (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && <div className="eyebrow mb-micro">{eyebrow}</div>}
            {title && <h3 className="text-card-title text-ink">{title}</h3>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
      {footer && <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3">{footer}</div>}
    </As>
  );
}

/* ─── Collapsible navigation (§3: nav expanded / collapsed) ──────────────── */

export interface NavItem {
  key: string;
  label: string;
  icon: IconName;
  to: string;
  active?: boolean;
  badge?: number;
  group?: string;
}

/**
 * Primary navigation that can collapse to icons. Expanded shows icon + label;
 * collapsed shows icons with visible labels on hover and focus (title).
 * Active stays fill + icon + 3 px indicator + aria-current in both states.
 *
 * Alignment (founder layout video): every icon sits in the same 24 px slot,
 * so all icons share one vertical axis (32 px from the nav edge, expanded or
 * collapsed) and every label starts on one left anchor whatever the glyph.
 * Groups are one section gap (32 px) apart.
 */
export function CollapsibleNav({
  items,
  label = 'Primary',
  collapsed,
  onCollapsedChange,
  header,
  footer,
}: {
  items: NavItem[];
  label?: string;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  header?: ReactNode;
  footer?: ReactNode;
}) {
  const groups: { name?: string; items: NavItem[] }[] = [];
  for (const it of items) {
    const last = groups[groups.length - 1];
    if (last && last.name === it.group) last.items.push(it);
    else groups.push({ name: it.group, items: [it] });
  }
  return (
    <nav
      aria-label={label}
      data-nav-state={collapsed ? 'collapsed' : 'expanded'}
      className={cn('flex shrink-0 flex-col border-r border-line bg-surface py-3 transition-[width] duration-standard ease-standard', collapsed ? 'w-nav-collapsed items-center' : 'w-nav px-2')}
    >
      {header && <div className={cn('mb-4 flex min-h-control items-center', collapsed ? 'justify-center' : 'px-3')}>{header}</div>}
      <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto">
        {groups.map((g, gi) => (
          <ul key={g.name ?? gi} role="list" aria-label={g.name} className="flex flex-col gap-1">
            {!collapsed && g.name && <li className="eyebrow pb-1 pl-11">{g.name}</li>}
            {g.items.map((it) => (
              <li key={it.key} className="relative">
                <NavLink
                  to={it.to}
                  aria-current={it.active ? 'page' : undefined}
                  aria-label={collapsed ? it.label : undefined}
                  title={collapsed ? it.label : undefined}
                  className={cn(
                    'flex min-h-control items-center gap-icon-label rounded-input text-sm transition-colors duration-quick',
                    collapsed ? 'w-control justify-center' : 'px-3',
                    it.active ? 'bg-accent-subtle font-medium text-ink' : 'text-ink-strong hover:bg-elevated',
                  )}
                >
                  <span data-nav-icon="" className="flex w-6 shrink-0 justify-center">
                    <Icon name={it.icon} size={20} className={it.active ? 'text-accent' : 'text-muted'} />
                  </span>
                  {!collapsed && <span data-nav-label="" className="min-w-0 flex-1 truncate">{it.label}</span>}
                  {!collapsed && it.badge ? <span className="font-mono text-micro text-muted tabular">{it.badge}</span> : null}
                </NavLink>
                {it.active && <span aria-hidden="true" className={cn('absolute top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r bg-accent', collapsed ? '-left-2.5' : '-left-2')} />}
              </li>
            ))}
          </ul>
        ))}
      </div>
      {footer && <div className={cn('mt-4', collapsed ? 'flex justify-center' : 'px-3')}>{footer}</div>}
      <button
        type="button"
        aria-expanded={!collapsed}
        onClick={() => onCollapsedChange(!collapsed)}
        className={cn('mt-4 inline-flex min-h-control items-center gap-icon-label rounded-input text-sm text-muted hover:bg-elevated hover:text-ink', collapsed ? 'w-control justify-center' : 'px-3')}
      >
        <span className="flex w-6 shrink-0 justify-center">
          <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} size={18} />
        </span>
        <span className={collapsed ? 'sr-only' : undefined}>{collapsed ? 'Expand navigation' : 'Collapse navigation'}</span>
      </button>
    </nav>
  );
}

/** Persisted collapsed state for CollapsibleNav. */
export function useNavCollapsed(storageKey: string, initial = false): [boolean, (v: boolean) => void] {
  const [v, setV] = useState<boolean>(() => {
    try {
      const s = localStorage.getItem(storageKey);
      return s === null ? initial : s === '1';
    } catch {
      return initial;
    }
  });
  const set = useCallback(
    (next: boolean) => {
      setV(next);
      try {
        localStorage.setItem(storageKey, next ? '1' : '0');
      } catch {
        /* storage unavailable: keep in memory */
      }
    },
    [storageKey],
  );
  return [v, set];
}

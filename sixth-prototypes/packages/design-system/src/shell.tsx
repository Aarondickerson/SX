import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router-dom';
import { cn } from './cn';
import { Icon, type IconName } from './icons';
import { IconButton } from './primitives';
import { useTheme } from './theme';
import { Drawer } from './overlay';
import { SixthAttribution } from './brand';
import type { Breakpoint } from './hooks';

/* ─── Skip link + frame ──────────────────────────────────────────────────── */

export function SkipLink({ target = 'main' }: { target?: string }) {
  return (
    <a
      href={`#${target}`}
      className="sr-only z-[80] rounded-control bg-accent-solid px-4 py-2 text-sm font-medium text-accent-on focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
    >
      Skip to content
    </a>
  );
}

/**
 * Layout frame shared by both apps: optional rail, optional secondary nav,
 * a top bar, the main landmark, and an optional right panel. Each app decides
 * what goes in every slot; the frame only owns landmarks and responsive grid.
 */
export function AppFrame({
  rail,
  sidebar,
  topbar,
  panel,
  bottomNav,
  children,
  className,
  navState,
  panelState,
}: {
  rail?: ReactNode;
  sidebar?: ReactNode;
  topbar?: ReactNode;
  panel?: ReactNode;
  bottomNav?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Exposed as data attributes so layout checks and the Design Lab can read the shell state. */
  navState?: 'expanded' | 'collapsed' | 'hidden';
  panelState?: 'open' | 'closed';
}) {
  return (
    <div data-nav={navState} data-panel={panelState} className={cn('sx-safe-x sx-safe-top flex h-full min-h-0 bg-bg text-ink', className)}>
      <SkipLink />
      {rail}
      {sidebar}
      <div className="flex min-w-0 flex-1 flex-col">
        {topbar}
        <div className="flex min-h-0 flex-1">
          <main id="main" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto focus:outline-none">
            {children}
          </main>
          {panel}
        </div>
        {bottomNav}
      </div>
    </div>
  );
}

/* ─── Rail with tooltips ─────────────────────────────────────────────────── */

interface Tip {
  label: string;
  top: number;
  left: number;
}

function RailTooltip({ tip }: { tip: Tip | null }) {
  if (!tip) return null;
  return createPortal(
    <div
      role="tooltip"
      style={{ position: 'fixed', top: tip.top, left: tip.left, transform: 'translateY(-50%)' }}
      className="pointer-events-none z-[70] whitespace-nowrap rounded-control border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink shadow-pop"
    >
      {tip.label}
    </div>,
    document.body,
  );
}

export interface RailEntry {
  key: string;
  label: string;
  icon: IconName;
  to: string;
  /** True when the current route belongs to this domain. */
  active?: boolean;
}

/** One icon-only rail link with its visible tooltip on hover and focus. */
export function RailLink({ to, label, icon, active }: { to: string; label: string; icon: IconName; active?: boolean }) {
  const [tip, setTip] = useState<Tip | null>(null);
  const show = useCallback((el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setTip({ label, top: r.top + r.height / 2, left: r.right + 8 });
  }, [label]);
  const hide = useCallback(() => setTip(null), []);
  return (
    <div className="relative">
      <NavLink
        to={to}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
        onMouseEnter={(e) => show(e.currentTarget)}
        onMouseLeave={hide}
        onFocus={(e) => show(e.currentTarget)}
        onBlur={hide}
        onClick={hide}
        className={cn(
          'flex h-11 w-11 items-center justify-center rounded-input transition-colors duration-quick',
          active ? 'bg-accent-subtle text-accent' : 'text-muted hover:bg-elevated hover:text-ink',
        )}
      >
        <Icon name={icon} size={21} />
      </NavLink>
      {active && <span aria-hidden="true" className="absolute -left-[10px] top-2.5 h-6 w-[3px] rounded-r bg-accent" />}
      <RailTooltip tip={tip} />
    </div>
  );
}

/** Icon-only primary navigation. Active = fill + icon + 3px indicator + aria-current (never hue alone). */
export function Rail({
  top,
  items,
  footer,
  label = 'Primary',
}: {
  top?: ReactNode;
  items: RailEntry[];
  footer?: ReactNode;
  label?: string;
}) {
  return (
    <nav aria-label={label} className="flex w-[64px] shrink-0 flex-col items-center gap-1 border-r border-line bg-surface py-3">
      {top && <div className="mb-3 flex h-11 items-center justify-center">{top}</div>}
      <ul role="list" className="flex flex-col items-center gap-1">
        {items.map((it) => (
          <li key={it.key}>
            <RailLink to={it.to} label={it.label} icon={it.icon} active={it.active} />
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col items-center gap-1">{footer}</div>
    </nav>
  );
}

/* ─── Written secondary navigation ───────────────────────────────────────── */

export interface SecondaryEntry {
  key: string;
  label: string;
  to: string;
  badge?: string | number;
  deferred?: boolean;
}

export function SecondaryNav({
  title,
  items,
  header,
  footer,
  label,
}: {
  title: string;
  items: SecondaryEntry[];
  header?: ReactNode;
  footer?: ReactNode;
  label?: string;
}) {
  return (
    <nav aria-label={label ?? `${title} sections`} className="flex w-[232px] shrink-0 flex-col border-r border-line bg-bg">
      {header}
      <div className="px-4 pb-2 pt-5">
        <div className="eyebrow">{title}</div>
      </div>
      <ul role="list" className="flex flex-col gap-0.5 px-2">
        {items.map((it) => (
          <li key={it.key}>
            <NavLink
              to={it.to}
              end
              className={({ isActive }) =>
                cn(
                  'flex min-h-10 items-center justify-between gap-2 rounded-control px-3 text-sm transition-colors duration-quick',
                  isActive ? 'bg-surface font-medium text-ink shadow-[inset_0_0_0_1px_rgb(var(--line))]' : 'text-ink-strong hover:bg-elevated',
                )
              }
            >
              <span className="truncate">{it.label}</span>
              {it.deferred ? (
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">Later</span>
              ) : it.badge !== undefined ? (
                <span className="font-mono text-[11px] text-muted tabular">{it.badge}</span>
              ) : null}
            </NavLink>
          </li>
        ))}
      </ul>
      {footer && <div className="mt-auto">{footer}</div>}
    </nav>
  );
}

/* ─── Top bar and theme toggle ───────────────────────────────────────────── */

export function TopBar({ start, center, end, className }: { start?: ReactNode; center?: ReactNode; end?: ReactNode; className?: string }) {
  return (
    <header className={cn('flex h-14 shrink-0 items-center gap-3 border-b border-line bg-bg/90 px-3 md:px-5', className)}>
      <div className="flex min-w-0 items-center gap-2">{start}</div>
      <div className="flex min-w-0 flex-1 justify-center">{center}</div>
      <div className="flex items-center gap-1">{end}</div>
    </header>
  );
}

export function ThemeToggle() {
  const { resolved, toggle } = useTheme();
  const next = resolved === 'dark' ? 'light' : 'dark';
  return <IconButton icon={resolved === 'dark' ? 'sun' : 'moon'} label={`Switch to ${next} theme`} onClick={toggle} />;
}

/* ─── Contextual intelligence dock ───────────────────────────────────────── */

/**
 * P05-D02 / P05-D07: contextual right panel on desktop, bottom sheet on
 * mobile, floating button when closed. Never a nav item.
 */
export function IntelligenceDock({
  open,
  onOpenChange,
  breakpoint,
  title = 'Sixth',
  subtitle,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  breakpoint: Breakpoint;
  title?: string;
  subtitle?: string;
  children: ReactNode;
}) {
  // The open button unmounts while the sheet is up, so the sheet cannot hand
  // focus back to it on close; the button takes it back itself.
  const refocus = useRef(false);
  const openButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    openButton.current?.focus();
  }, [open]);
  if (!open) {
    return (
      <button
        type="button"
        ref={openButton}
        onClick={() => onOpenChange(true)}
        aria-label="Open Sixth"
        className="glass fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full px-4 text-sm font-medium text-ink shadow-pop"
        style={breakpoint === 'mobile' ? { bottom: 76 } : undefined}
      >
        <Icon name="sparkle" size={18} className="text-accent" />
        Sixth
      </button>
    );
  }
  if (breakpoint !== 'desktop') {
    return (
      <Drawer
        open
        title={title}
        side="bottom"
        onClose={() => {
          refocus.current = true;
          onOpenChange(false);
        }}
      >
        {children}
      </Drawer>
    );
  }
  return (
    <aside aria-label="Sixth" className="flex w-[360px] shrink-0 flex-col border-l border-line bg-ai-surface">
      <div className="flex items-center justify-between gap-2 border-b border-ai-border px-4 py-2.5">
        <div className="min-w-0">
          <SixthAttribution />
          {subtitle && <div className="truncate text-xs text-muted">{subtitle}</div>}
        </div>
        <IconButton icon="close" label="Close Sixth" onClick={() => onOpenChange(false)} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{children}</div>
    </aside>
  );
}

/* ─── Mobile bottom navigation ───────────────────────────────────────────── */

export function BottomNav({ items, label = 'Primary' }: { items: RailEntry[]; label?: string }) {
  return (
    <nav aria-label={label} className="sx-safe-bottom flex min-h-bottombar shrink-0 items-stretch border-t border-line bg-surface md:hidden">
      {items.map((it) => (
        <NavLink
          key={it.key}
          to={it.to}
          aria-current={it.active ? 'page' : undefined}
          className={cn(
            'flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
            it.active ? 'text-accent' : 'text-muted',
          )}
        >
          <Icon name={it.icon} size={20} />
          {it.label}
        </NavLink>
      ))}
    </nav>
  );
}

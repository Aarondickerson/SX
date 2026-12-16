import { Fragment, useCallback, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { Icon, Sparkle, type IconName } from '@/components/icons';
import { UserMenu } from './UserMenu';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';
import { ADMIN_NAV, NAV_GROUPS, type NavItem } from '@/lib/config';
import { useBrand } from '@/lib/brand';
import { useSession } from '@/lib/session';
import { cn } from '@/lib/cn';

const iconFor: Record<string, IconName> = {
  home: 'home',
  patients: 'patients',
  tasks: 'tasks',
  schedule: 'schedule',
  inbox: 'inbox',
  smile: 'smile',
  growth: 'growth',
  performance: 'performance',
  insurance: 'insurance',
  services: 'service',
  settings: 'settings',
  billing: 'billing',
  support: 'support',
};

/* ─── Rail tooltip (icon-only items expose a visible label on hover/focus) ──── */

interface Tip {
  label: string;
  top: number;
  left: number;
}
interface TipApi {
  show: (e: { currentTarget: HTMLElement }, label: string) => void;
  hide: () => void;
}

function useRailTip(): { tip: Tip | null; api: TipApi } {
  const [tip, setTip] = useState<Tip | null>(null);
  const show = useCallback((e: { currentTarget: HTMLElement }, label: string) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ label, top: r.top + r.height / 2, left: r.right + 8 });
  }, []);
  const hide = useCallback(() => setTip(null), []);
  return { tip, api: { show, hide } };
}

function RailTooltip({ tip }: { tip: Tip | null }) {
  if (!tip) return null;
  return createPortal(
    <div
      role="tooltip"
      style={{ position: 'fixed', top: tip.top, left: tip.left, transform: 'translateY(-50%)' }}
      className="pointer-events-none z-[70] whitespace-nowrap rounded-md border border-line bg-elev px-2.5 py-1 text-xs font-medium text-ink-pri shadow-pop"
    >
      {tip.label}
    </div>,
    document.body,
  );
}

/* ─────────────────────────────── Nav item ─────────────────────────────────── */

function tipBinders(api: TipApi, label: string) {
  return {
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => api.show(e, label),
    onMouseLeave: api.hide,
    onFocus: (e: React.FocusEvent<HTMLElement>) => api.show(e, label),
    onBlur: api.hide,
  };
}

function Item({
  item,
  collapsed,
  onNavigate,
  tip,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
  tip: TipApi;
}) {
  const { canAccess, moduleAvailable } = useSession();
  const IconCmp = Icon[iconFor[item.key]];
  const allowed = canAccess(item.key);
  const available = moduleAvailable(item.key);

  // Role-denied destinations are hidden entirely — never dimmed (Aaron ruling
  // 2026-12-16, SX-DESIGN-NAV-001 §6a). Server authorization is authoritative;
  // the UI only reflects it. Empty domains are dropped by SidebarContent.
  if (!allowed) return null;

  // Entitled, but the module is unavailable / in development / requires an extra
  // subscription: retain a locked, aria-disabled "in discovery" state (never
  // opacity-only — disabled text is contrast-exempt). SX-DESIGN-NAV-001 §7.
  if (!available) {
    const gatedLabel = `${item.label} — not available yet, in discovery`;
    if (collapsed) {
      return (
        <div
          aria-label={gatedLabel}
          aria-disabled="true"
          className="relative flex h-11 w-11 items-center justify-center rounded-[10px] text-ink-ter"
          {...tipBinders(tip, gatedLabel)}
        >
          <IconCmp size={20} />
          <Icon.lock size={11} className="absolute bottom-1 right-1" />
        </div>
      );
    }
    return (
      <div
        className="flex min-h-[44px] items-center gap-3 rounded-[10px] px-3 py-2 text-ink-ter"
        aria-disabled="true"
        title="Not available yet — in discovery"
      >
        <IconCmp size={20} />
        <span className="flex-1 text-sm">{item.label}</span>
        <Icon.lock size={14} />
      </div>
    );
  }

  const stateClasses = ({ isActive }: { isActive: boolean }) =>
    cn(
      'transition-colors',
      isActive
        ? 'bg-plum-dim font-semibold text-plum-bright'
        : 'text-ink-sec hover:bg-elev hover:text-ink-pri',
    );

  if (collapsed) {
    return (
      <NavLink
        to={item.path}
        onClick={onNavigate}
        aria-label={item.label}
        className={(s) => cn('flex h-11 w-11 items-center justify-center rounded-[10px]', stateClasses(s))}
        {...tipBinders(tip, item.label)}
      >
        <IconCmp size={20} />
      </NavLink>
    );
  }

  return (
    <NavLink
      to={item.path}
      onClick={onNavigate}
      className={(s) => cn('flex min-h-[44px] items-center gap-3 rounded-[10px] px-3 py-2 text-sm', stateClasses(s))}
    >
      <IconCmp size={20} />
      <span className="flex-1">{item.label}</span>
    </NavLink>
  );
}

/* ─────────────────────────── Sixth global launcher ────────────────────────── */

function SixthLauncher({ collapsed, tip, onLaunch }: { collapsed: boolean; tip: TipApi; onLaunch: () => void }) {
  const { brand } = useBrand();
  const label = `Ask ${brand.ai}`;

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onLaunch}
        aria-label={label}
        className="flex h-11 w-11 items-center justify-center rounded-[11px] border border-ai-border bg-ai-surface text-ai-accent transition-colors hover:bg-elev"
        {...tipBinders(tip, label)}
      >
        <Sparkle size={18} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onLaunch}
      aria-label={`Search or ask ${brand.ai}`}
      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[11px] border border-ai-border bg-ai-surface px-3 text-sm text-ai-text-2 transition-colors hover:text-ai-text"
    >
      <Sparkle size={18} className="shrink-0 text-ai-accent" />
      <span className="flex-1 text-left">Ask {brand.ai}…</span>
      <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-eyebrow">⌘K</span>
    </button>
  );
}

/* ──────────────────────────────── Sidebar ─────────────────────────────────── */

export function SidebarContent({
  variant = 'expanded',
  onNavigate,
  collapsible = false,
  onToggleCollapse,
  toggleLabel,
}: {
  variant?: 'expanded' | 'rail';
  onNavigate?: () => void;
  collapsible?: boolean;
  onToggleCollapse?: () => void;
  toggleLabel?: string;
}) {
  const { canAccess } = useSession();
  const nav = useNavigate();
  const { tip, api } = useRailTip();
  const collapsed = variant === 'rail';

  // Role-scoped IA: keep only destinations the role may access, then drop any
  // primary domain left with no accessible destinations (Aaron ruling
  // 2026-12-16). Entitled-but-unavailable items stay (they render locked).
  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => canAccess(i.key)),
  })).filter((g) => g.items.length > 0);

  // Global contextual-intelligence launcher (never a nav tab). For now it opens
  // the global search surface; relabels per tenant via brand.ai.
  const onLaunch = useCallback(() => {
    onNavigate?.();
    nav('/patients');
  }, [nav, onNavigate]);

  const adminItems = ADMIN_NAV.filter((i) => canAccess(i.key));

  if (collapsed) {
    return (
      <div className="flex h-full w-[72px] flex-col items-center bg-surface">
        <div className="flex flex-col items-center gap-2 pb-2 pt-5">
          <WorkspaceSwitcher collapsed />
          {collapsible && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={toggleLabel ?? 'Expand sidebar'}
              title={`${toggleLabel ?? 'Expand sidebar'} (⌘\\)`}
              className="flex h-9 w-9 items-center justify-center rounded-[10px] text-ink-sec transition-colors hover:bg-elev hover:text-ink-pri"
            >
              <Icon.chevRight size={18} />
            </button>
          )}
        </div>
        <div className="px-2 pb-1">
          <SixthLauncher collapsed tip={api} onLaunch={onLaunch} />
        </div>
        <div className="mx-auto my-2 h-px w-6 bg-line" aria-hidden="true" />
        <nav aria-label="Primary" className="flex flex-1 flex-col items-center gap-0.5 overflow-y-auto px-2">
          {groups.map((g, idx) => (
            <Fragment key={g.key}>
              {idx > 0 && <div className="my-1 h-px w-6 bg-line" aria-hidden="true" />}
              {g.items.map((i) => (
                <Item key={i.key} item={i} collapsed onNavigate={onNavigate} tip={api} />
              ))}
            </Fragment>
          ))}
        </nav>
        {adminItems.length > 0 && (
          <div className="flex flex-col items-center gap-0.5 px-2 pb-1">
            <div className="my-1 h-px w-6 bg-line" aria-hidden="true" />
            {adminItems.map((i) => (
              <Item key={i.key} item={i} collapsed onNavigate={onNavigate} tip={api} />
            ))}
          </div>
        )}
        <div className="p-2">
          <UserMenu collapsed />
        </div>
        <RailTooltip tip={tip} />
      </div>
    );
  }

  return (
    <div className="flex h-full w-[248px] flex-col bg-surface">
      <div className="flex items-center gap-1 px-3 pb-2 pt-4">
        <div className="min-w-0 flex-1">
          <WorkspaceSwitcher />
        </div>
        {collapsible && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={toggleLabel ?? 'Collapse sidebar'}
            title={`${toggleLabel ?? 'Collapse sidebar'} (⌘\\)`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-ink-sec transition-colors hover:bg-elev hover:text-ink-pri"
          >
            <Icon.chevLeft size={18} />
          </button>
        )}
      </div>
      <div className="px-3 pt-1">
        <SixthLauncher collapsed={false} tip={api} onLaunch={onLaunch} />
      </div>
      <div className="mx-4 my-3 h-px bg-line" />
      <nav aria-label="Primary" className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {groups.map((g) => (
          <div key={g.key} role="group" aria-label={g.label}>
            <div className="eyebrow px-3 pb-1 pt-3">{g.label}</div>
            {g.items.map((i) => (
              <Item key={i.key} item={i} collapsed={false} onNavigate={onNavigate} tip={api} />
            ))}
          </div>
        ))}
      </nav>
      {adminItems.length > 0 && (
        <div className="border-t border-line px-3 py-2">
          <div className="eyebrow px-3 pb-1 pt-1">Admin</div>
          {adminItems.map((i) => (
            <Item key={i.key} item={i} collapsed={false} onNavigate={onNavigate} tip={api} />
          ))}
        </div>
      )}
      <div className="p-3">
        <UserMenu />
      </div>
    </div>
  );
}

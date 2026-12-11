import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from '@/components/icons';
import { Logo } from '@/components/ui/Logo';
import { UserMenu } from './UserMenu';
import { NAV, SECONDARY_NAV, type NavItem } from '@/lib/config';
import { useSession } from '@/lib/session';
import { cn } from '@/lib/cn';

const iconFor: Record<string, IconName> = {
  home: 'home',
  patients: 'patients',
  schedule: 'schedule',
  inbox: 'tasks',
  smile: 'smile',
  growth: 'growth',
  performance: 'performance',
  insurance: 'insurance',
  settings: 'settings',
  billing: 'billing',
  support: 'support',
};

function Item({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const { canAccess, moduleAvailable } = useSession();
  const IconCmp = Icon[iconFor[item.key]];
  const available = moduleAvailable(item.key);
  const allowed = canAccess(item.key);

  if (item.gated && !available) {
    return (
      <div
        className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-ink-ter"
        title="Not available yet — in discovery"
      >
        <IconCmp size={20} />
        <span className="flex-1 text-sm">{item.label}</span>
        <Icon.lock size={14} />
      </div>
    );
  }

  return (
    <NavLink
      to={item.path}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm transition-colors',
          !allowed && 'opacity-40 pointer-events-none',
          isActive
            ? 'bg-plum-dim font-semibold text-plum-bright'
            : 'text-ink-sec hover:bg-elev hover:text-ink-pri',
        )
      }
    >
      <IconCmp size={20} />
      <span className="flex-1">{item.label}</span>
    </NavLink>
  );
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { canAccess } = useSession();
  return (
    <div className="flex h-full w-[248px] flex-col bg-surface">
      <div className="px-4 pb-2 pt-5">
        <Logo size={28} />
      </div>
      <div className="mx-4 my-3 h-px bg-line" />
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
        <div className="eyebrow px-3 pb-1 pt-1">Workspace</div>
        {NAV.map((i) => (
          <Item key={i.key} item={i} onNavigate={onNavigate} />
        ))}
        <div className="eyebrow px-3 pb-1 pt-4">Admin</div>
        {SECONDARY_NAV.filter((i) => canAccess(i.key)).map((i) => (
          <Item key={i.key} item={i} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="p-3">
        <UserMenu />
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden shrink-0 border-r border-line lg:block">
      <SidebarContent />
    </aside>
  );
}

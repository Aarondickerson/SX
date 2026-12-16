import { useNavigate } from 'react-router-dom';
import { Icon } from '@/components/icons';
import { IconButton } from '@/components/ui/primitives';
import { Logo } from '@/components/ui/Logo';
import { LocationSwitcher } from './LocationSwitcher';
import { BrandSwitcher } from './BrandSwitcher';
import { DemoTag } from '@/components/ui/states';
import { useBrand } from '@/lib/brand';

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const nav = useNavigate();
  const { brand } = useBrand();
  return (
    <header className="flex h-[65px] shrink-0 items-center gap-3 border-b border-line bg-surface px-4 lg:px-6">
      {/* mobile: hamburger + logo (tablet uses the persistent rail's expand control) */}
      <button
        className="flex h-11 w-11 items-center justify-center rounded-[10px] text-ink-pri hover:bg-elev md:hidden"
        onClick={onOpenMenu}
        aria-label="Open menu"
      >
        <Icon.menu size={22} />
      </button>
      <div className="md:hidden">
        <Logo size={26} />
      </div>

      {/* desktop: global search + contextual intelligence launcher (relabels per tenant) */}
      <div className="hidden flex-1 lg:block">
        <button
          onClick={() => nav('/patients')}
          aria-label={`Search or ask ${brand.ai}`}
          className="flex h-10 w-full max-w-md items-center gap-2.5 rounded-[11px] border border-line bg-canvas px-3.5 text-left text-sm text-ink-ter transition-colors hover:border-ink-ter"
        >
          <Icon.search size={17} />
          Search or ask {brand.ai}…
          <span className="ml-auto rounded border border-line px-1.5 py-0.5 font-mono text-[10px]">⌘K</span>
        </button>
      </div>

      <div className="flex flex-1 items-center justify-end gap-2 lg:flex-none">
        <div className="hidden md:block">
          <BrandSwitcher />
        </div>
        <DemoTag />
        <div className="hidden sm:block">
          <LocationSwitcher compact />
        </div>
        <IconButton label="Search" className="lg:hidden" onClick={() => nav('/patients')}>
          <Icon.search size={18} />
        </IconButton>
        <IconButton label="Notifications">
          <Icon.bell size={18} />
        </IconButton>
      </div>
    </header>
  );
}

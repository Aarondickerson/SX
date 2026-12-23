import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/icons';
import { BRANDS, useBrand, type BrandId } from '@/lib/brand';
import { useSession } from '@/lib/session';
import { cn } from '@/lib/cn';

/**
 * Consolidated workspace identity + location + white-label skin control, living
 * in the sidebar header (SX-DESIGN-NAV-001 head anatomy; Aaron ruling
 * 2026-12-16). Expanded shows the full switcher; the rail / collapsed form shows
 * the workspace mark only and opens the same menu as a popover.
 */
export function WorkspaceSwitcher({ collapsed = false }: { collapsed?: boolean }) {
  const { brand, brandId, setBrand } = useBrand();
  const { location, locationId, availableLocations, canAllLocations, setLocation } = useSession();
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const currentLocation =
    locationId === 'all' ? 'All locations' : location?.name ?? 'Select location';

  const toggle = useCallback(() => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      // Collapsed rail: open to the right of the mark. Expanded: below the head.
      setAnchor(
        collapsed
          ? { top: r.top, left: r.right + 8 }
          : { top: r.bottom + 6, left: r.left },
      );
    }
    setOpen((o) => !o);
  }, [open, collapsed]);

  const close = useCallback(() => setOpen(false), []);

  const menu = open
    ? createPortal(
        <>
          <div className="fixed inset-0 z-[60]" onClick={close} aria-hidden="true" />
          <div
            role="menu"
            aria-label="Workspace, location and skin"
            style={{ position: 'fixed', top: anchor?.top, left: anchor?.left }}
            className="z-[61] w-64 animate-fade-in rounded-xl border border-line bg-elev p-1.5 shadow-pop"
          >
            <div className="flex items-center gap-2.5 px-2 py-2">
              <WorkspaceMark mark={brand.mark} size={28} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink-pri">
                  {brand.product}
                </span>
                <span className="block truncate text-xs text-ink-ter">Powered by SX Core</span>
              </span>
            </div>

            <div className="eyebrow px-2.5 pb-1 pt-2">Switch location</div>
            {availableLocations.map((l) => (
              <button
                key={l.id}
                role="menuitemradio"
                aria-checked={locationId === l.id}
                onClick={() => {
                  setLocation(l.id);
                  close();
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface',
                  locationId === l.id ? 'text-plum-bright' : 'text-ink-pri',
                )}
              >
                <span>
                  <span className="font-medium">{l.name}</span>
                  <span className="block text-xs text-ink-ter">{l.address.split(',')[0]}</span>
                </span>
                {locationId === l.id && <Icon.check size={16} />}
              </button>
            ))}
            {canAllLocations && (
              <button
                role="menuitemradio"
                aria-checked={locationId === 'all'}
                onClick={() => {
                  setLocation('all');
                  close();
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface',
                  locationId === 'all' ? 'text-plum-bright' : 'text-ink-pri',
                )}
              >
                <span className="font-medium">All locations</span>
                {locationId === 'all' && <Icon.check size={16} />}
              </button>
            )}

            <div className="eyebrow mt-1 border-t border-line px-2.5 pb-1 pt-2.5">
              Brand / white-label skin
            </div>
            {(Object.keys(BRANDS) as BrandId[]).map((id) => {
              const b = BRANDS[id];
              return (
                <button
                  key={id}
                  role="menuitemradio"
                  aria-checked={brandId === id}
                  onClick={() => {
                    setBrand(id);
                    close();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-surface"
                >
                  <WorkspaceMark mark={b.mark} size={26} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink-pri">{b.product}</span>
                    <span className="block text-xs text-ink-ter">
                      {id === 'sx' ? 'Chalk + Carbon · light' : 'Dark plum'}
                    </span>
                  </span>
                  {brandId === id && <Icon.check size={16} className="text-plum-bright" />}
                </button>
              );
            })}
          </div>
        </>,
        document.body,
      )
    : null;

  if (collapsed) {
    return (
      <>
        <button
          ref={btnRef}
          type="button"
          onClick={toggle}
          aria-label={`${brand.product} — ${currentLocation}. Switch workspace location or skin`}
          aria-haspopup="menu"
          aria-expanded={open}
          className="flex h-9 w-9 items-center justify-center rounded-[10px] transition-colors hover:bg-elev"
        >
          <WorkspaceMark mark={brand.mark} size={32} />
        </button>
        {menu}
      </>
    );
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-label={`${brand.product} — ${currentLocation}. Switch workspace location or skin`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[11px] px-2 py-1.5 text-left transition-colors hover:bg-elev"
      >
        <WorkspaceMark mark={brand.mark} size={32} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-ink-pri">{brand.product}</span>
            <span className="rounded bg-elev px-1 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ink-ter">
              Demo
            </span>
          </span>
          <span className="block truncate text-xs text-ink-sec">{currentLocation}</span>
        </span>
        <Icon.chevDown size={15} className="shrink-0 text-ink-ter" />
      </button>
      {menu}
    </>
  );
}

function WorkspaceMark({ mark, size }: { mark: string; size: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-lg bg-plum font-logo text-white"
      style={{ width: size, height: size, fontSize: size * (mark.length > 1 ? 0.4 : 0.52) }}
    >
      {mark}
    </span>
  );
}

import { useState } from 'react';
import { Icon } from '@/components/icons';
import { useSession } from '@/lib/session';
import { cn } from '@/lib/cn';

export function LocationSwitcher({ compact = false }: { compact?: boolean }) {
  const { location, locationId, availableLocations, canAllLocations, setLocation } = useSession();
  const [open, setOpen] = useState(false);

  const current = locationId === 'all' ? 'All locations' : location?.name ?? 'Select location';

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex items-center gap-2 rounded-[10px] border border-line bg-surface text-ink-pri transition-colors hover:bg-elev',
          compact ? 'h-9 px-3' : 'h-10 px-3.5',
        )}
      >
        <Icon.pin size={16} className="text-ink-sec" />
        <span className="text-sm font-medium">{current}</span>
        <Icon.chevDown size={15} className="text-ink-sec" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-60 animate-fade-in rounded-xl border border-line bg-elev p-1.5 shadow-pop">
            <div className="eyebrow px-2.5 py-1.5">Switch location</div>
            {availableLocations.map((l) => (
              <button
                key={l.id}
                onClick={() => {
                  setLocation(l.id);
                  setOpen(false);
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
                onClick={() => {
                  setLocation('all');
                  setOpen(false);
                }}
                className={cn(
                  'mt-1 flex w-full items-center justify-between rounded-lg border-t border-line px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface',
                  locationId === 'all' ? 'text-plum-bright' : 'text-ink-pri',
                )}
              >
                <span className="font-medium">All locations</span>
                {locationId === 'all' && <Icon.check size={16} />}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

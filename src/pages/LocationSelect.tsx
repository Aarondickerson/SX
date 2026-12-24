import { useNavigate } from 'react-router-dom';
import { Logo, PoweredBy } from '@/components/ui/Logo';
import { Icon } from '@/components/icons';
import { useSession } from '@/lib/session';
import { cn } from '@/lib/cn';

export default function LocationSelect() {
  const { availableLocations, canAllLocations, setLocation, user } = useSession();
  const nav = useNavigate();

  function pick(id: string) {
    setLocation(id);
    nav('/home');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-[520px]">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Logo size={40} />
          <div>
            <h1 className="font-display text-xl font-bold text-ink-pri">Choose a location</h1>
            <p className="mt-1 text-sm text-ink-sec">
              You’re signed in as {user?.name}. Your work is scoped to the location you pick.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {availableLocations.map((l) => (
            <button
              key={l.id}
              onClick={() => pick(l.id)}
              className="group flex items-center gap-4 rounded-xl border border-line bg-surface p-4 text-left transition-colors hover:border-accent-solid hover:bg-elev"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-subtle font-mono text-sm font-bold text-accent">
                {l.short}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-ink-pri">{l.name}</span>
                <span className="block truncate text-sm text-ink-sec">{l.address}</span>
              </span>
              <Icon.chevRight size={18} className="text-ink-ter group-hover:text-accent" />
            </button>
          ))}

          {canAllLocations && (
            <button
              onClick={() => pick('all')}
              className="flex items-center gap-4 rounded-xl border border-dashed border-line bg-surface/50 p-4 text-left transition-colors hover:border-accent-solid hover:bg-elev"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-elev text-ink-sec">
                <Icon.performance size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-ink-pri">All locations</span>
                <span className="block text-sm text-ink-sec">
                  Leadership view — authorized cross-location aggregates
                </span>
              </span>
              <Icon.chevRight size={18} className={cn('text-ink-ter')} />
            </button>
          )}
        </div>

        <div className="mt-8 flex items-center justify-center">
          <PoweredBy />
        </div>
      </div>
    </div>
  );
}

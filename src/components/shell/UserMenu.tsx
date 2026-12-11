import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@/components/icons';
import { Avatar } from '@/components/ui/primitives';
import { useSession } from '@/lib/session';
import { ROLES, USERS } from '@/lib/config';
import { cn } from '@/lib/cn';

export function UserMenu({ collapsed = false }: { collapsed?: boolean }) {
  const { user, logout, switchUser } = useSession();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  if (!user) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface p-2 text-left transition-colors hover:bg-elev',
          collapsed && 'justify-center',
        )}
      >
        <Avatar initials={user.initials} size={34} />
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink-pri">{user.name}</span>
              <span className="block truncate text-xs text-ink-sec">{ROLES[user.role].label}</span>
            </span>
            <Icon.chevDown size={16} className="text-ink-ter" />
          </>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full left-0 z-50 mb-2 w-64 animate-fade-in rounded-xl border border-line bg-elev p-1.5 shadow-pop">
            <div className="px-2.5 py-2">
              <div className="text-sm font-semibold text-ink-pri">{user.name}</div>
              <div className="text-xs text-ink-sec">{user.email}</div>
            </div>
            <div className="eyebrow px-2.5 py-1.5">Demo: switch role</div>
            {USERS.map((u) => (
              <button
                key={u.id}
                onClick={() => {
                  switchUser(u.id);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-surface',
                  u.id === user.id ? 'text-plum-bright' : 'text-ink-pri',
                )}
              >
                <span>
                  {u.name}
                  <span className="block text-xs text-ink-ter">{ROLES[u.role].label}</span>
                </span>
                {u.id === user.id && <Icon.check size={15} />}
              </button>
            ))}
            <button
              onClick={() => {
                logout();
                nav('/login');
              }}
              className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-line px-2.5 py-2 text-left text-sm text-ink-sec transition-colors hover:bg-surface hover:text-ink-pri"
            >
              <Icon.logout size={16} />
              Sign out
            </button>
          </div>
        </>
      )}
    </div>
  );
}

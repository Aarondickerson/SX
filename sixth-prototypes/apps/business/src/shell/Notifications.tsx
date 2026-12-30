import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconButton, SimulatedTag, cn } from '@px/design-system';
import { markRead, newestFirst, unreadCount } from '@px/shared-capabilities';
import { businessStore, effectiveConfig, useBusiness } from '../data/store';
import { notificationsFor } from '../domain/notifications';
import { useActor } from '../hooks/access';

const timeFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

export function Notifications() {
  const navigate = useNavigate();
  const actor = useActor();
  const list = useBusiness((s) => notificationsFor(s, actor.name, effectiveConfig(s).preferences.notifyOverdue));
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const unread = unreadCount(list);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      bell.current?.focus();
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const setAll = (next: typeof list) =>
    businessStore.setState((s) => {
      const derived = next.filter((n) => n.read && n.id.startsWith('ovd:')).map((n) => n.id);
      return {
        ...s,
        notifications: next.filter((n) => !n.id.startsWith('ovd:')),
        derivedRead: [...new Set([...(s.derivedRead ?? []), ...derived])],
      };
    });

  return (
    <div ref={ref} className="relative">
      <IconButton
        ref={bell}
        icon="bell"
        label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        badge={unread || undefined}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
      />
      {open && (
        <div role="region" aria-label="Notifications" className="absolute right-0 top-12 z-50 w-[340px] rounded-card border border-line bg-surface shadow-pop">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <span className="text-sm font-semibold text-ink">Notifications</span>
            <div className="flex items-center gap-2">
              <SimulatedTag>In-app only</SimulatedTag>
              {unread > 0 && (
                <button type="button" className="text-xs font-medium text-accent underline-offset-2 hover:underline" onClick={() => setAll(markRead(list))}>
                  Mark all read
                </button>
              )}
            </div>
          </div>
          <ul role="list" className="max-h-80 overflow-y-auto">
            {newestFirst(list).map((n) => (
              <li key={n.id} className="border-b border-line last:border-0">
                <button
                  type="button"
                  className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-elevated"
                  onClick={() => {
                    setAll(markRead(list, n.id));
                    setOpen(false);
                    if (n.href) navigate(n.href);
                  }}
                >
                  <span aria-hidden="true" className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent')} />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-sm', n.read ? 'text-ink-strong' : 'font-medium text-ink')}>
                      {n.title}
                      {!n.read && <span className="sr-only"> (unread)</span>}
                    </span>
                    {n.body && <span className="block text-xs text-muted">{n.body}</span>}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-muted tabular">{timeFmt.format(new Date(n.createdAt))}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

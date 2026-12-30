import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconButton, SimulatedTag, cn } from '@px/design-system';
import { markRead, newestFirst, unreadCount } from '@px/shared-capabilities';
import { patch, prefsOf, usePersonal } from '../data/store';

const timeFmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** In-app notifications only; delivery to email or phone is never simulated as sent (P03-D05). */
export function Notifications() {
  const navigate = useNavigate();
  const list = usePersonal((s) => s.notifications);
  const attention = usePersonal((s) => prefsOf(s, s.actingId).attention);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const shown = attention === 'quiet' ? list.filter((n) => n.kind !== 'update') : list;
  const unread = unreadCount(shown);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const setAll = (next: typeof list) => patch((s) => ({ ...s, notifications: next }));

  return (
    <div ref={ref} className="relative">
      <IconButton icon="bell" label={unread ? `Notifications, ${unread} unread` : 'Notifications'} badge={unread || undefined} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)} />
      {open && (
        <div role="region" aria-label="Notifications" className="absolute right-0 top-12 z-50 w-[min(340px,calc(100vw-24px))] rounded-card border border-line bg-surface shadow-pop">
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
          {shown.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">You’re all caught up.</p>
          ) : (
            <ul role="list" className="max-h-80 overflow-y-auto">
              {newestFirst(shown).map((n) => (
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
          )}
          {attention === 'quiet' && <p className="border-t border-line px-4 py-2 text-xs text-muted">Quiet mode hides updates. Change it in Settings.</p>}
        </div>
      )}
    </div>
  );
}

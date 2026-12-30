import { useNavigate } from 'react-router-dom';
import { NotificationsButton } from '@px/design-system';
import { markRead, newestFirst } from '@px/shared-capabilities';
import { patch, prefsOf, usePersonal } from '../data/store';

/** In-app notifications only; delivery to email or phone is never simulated as sent (P03-D05). */
export function Notifications() {
  const navigate = useNavigate();
  const list = usePersonal((s) => s.notifications);
  const attention = usePersonal((s) => prefsOf(s, s.actingId).attention);
  const shown = attention === 'quiet' ? list.filter((n) => n.kind !== 'update') : list;
  const setAll = (next: typeof list) => patch((s) => ({ ...s, notifications: next }));

  return (
    <NotificationsButton
      items={newestFirst(shown)}
      onMarkAllRead={() => setAll(markRead(list))}
      onOpenItem={(item) => {
        setAll(markRead(list, item.id));
        const href = list.find((n) => n.id === item.id)?.href;
        if (href) navigate(href);
      }}
      footer={attention === 'quiet' ? 'Quiet mode hides updates. Change it in Settings.' : undefined}
    />
  );
}

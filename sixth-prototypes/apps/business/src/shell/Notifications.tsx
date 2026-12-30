import { useNavigate } from 'react-router-dom';
import { NotificationsButton } from '@px/design-system';
import { markRead, newestFirst } from '@px/shared-capabilities';
import { businessStore, effectiveConfig, useBusiness } from '../data/store';
import { notificationsFor } from '../domain/notifications';
import { useActor } from '../hooks/access';

export function Notifications() {
  const navigate = useNavigate();
  const actor = useActor();
  const list = useBusiness((s) => notificationsFor(s, actor.name, effectiveConfig(s).preferences.notifyOverdue));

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
    <NotificationsButton
      items={newestFirst(list)}
      onMarkAllRead={() => setAll(markRead(list))}
      onOpenItem={(n) => {
        setAll(markRead(list, n.id));
        const href = list.find((x) => x.id === n.id)?.href;
        if (href) navigate(href);
      }}
    />
  );
}

/** Contextual notification model shared by both apps. Delivery is always simulated (in-app only). */

export type NotificationKind = 'attention' | 'update' | 'usage' | 'system';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body?: string;
  /** Route that resolves the notification in context. */
  href?: string;
  createdAt: string;
  read: boolean;
  /** Record this notification is about, so it can be shown in that record's context. */
  recordId?: string;
}

export function unreadCount(list: AppNotification[]): number {
  return list.filter((n) => !n.read).length;
}

export function forRecord(list: AppNotification[], recordId: string): AppNotification[] {
  return list.filter((n) => n.recordId === recordId);
}

export function markRead(list: AppNotification[], id?: string): AppNotification[] {
  return list.map((n) => (id === undefined || n.id === id ? { ...n, read: true } : n));
}

export function newestFirst(list: AppNotification[]): AppNotification[] {
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

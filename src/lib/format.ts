import type { ISODate } from './types';

export function relTime(iso?: ISODate): string {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const past = diff >= 0;
  const s = Math.abs(diff) / 1000;
  const m = s / 60;
  const h = m / 60;
  const d = h / 24;
  let out: string;
  if (s < 60) out = 'just now';
  else if (m < 60) out = `${Math.round(m)} min`;
  else if (h < 24) out = `${Math.round(h)}h`;
  else if (d < 30) out = `${Math.round(d)} day${Math.round(d) === 1 ? '' : 's'}`;
  else out = `${Math.round(d / 30)} mo`;
  if (out === 'just now') return out;
  return past ? `${out} ago` : `in ${out}`;
}

export function isOverdue(iso?: ISODate): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() < Date.now();
}

export function fullName(c: { firstName: string; lastName: string }): string {
  return `${c.firstName} ${c.lastName}`;
}

export function initials(c: { firstName: string; lastName: string }): string {
  return `${c.firstName[0] ?? ''}${c.lastName[0] ?? ''}`.toUpperCase();
}

export function dateLabel(iso?: ISODate): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function timeLabel(iso?: ISODate): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function money(n?: number): string {
  if (n == null) return '—';
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

export function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

export function todayLabel(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

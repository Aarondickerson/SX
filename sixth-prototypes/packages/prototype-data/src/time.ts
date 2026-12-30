/**
 * Seeds are written relative to "today" so the prototypes always look current.
 * `at(0, 9, 30)` is today at 09:30 local; `at(-2)` is two days ago at 09:00.
 */
export function at(dayOffset: number, hour = 9, minute = 0): string {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  d.setDate(d.getDate() + dayOffset);
  return d.toISOString();
}

export function isSameDay(a: string | Date, b: string | Date = new Date()): boolean {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}

export function isOverdue(iso: string, now = new Date()): boolean {
  return new Date(iso).getTime() < now.getTime() && !isSameDay(iso, now);
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

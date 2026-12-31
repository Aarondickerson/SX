import type { BusinessState } from '../data/types';

/** A metric value is a number, or explicitly unknown — never a silent zero. */
export type MetricValue = { kind: 'number'; value: number; unit?: string } | { kind: 'unknown'; why: string };

export interface Metric {
  id: string;
  label: string;
  value: MetricValue;
  definition: string;
  source: string;
  simulated?: boolean;
}

const DAY = 86_400_000;
const within = (iso: string | undefined, days: number, now: number) => !!iso && now - new Date(iso).getTime() <= days * DAY && new Date(iso).getTime() <= now;

/** Deterministic metric definitions (U08). Same state in, same numbers out. */
export function computeMetrics(s: BusinessState, now = Date.now()): Metric[] {
  const recent = s.inquiries.filter((i) => within(i.receivedAt, 7, now));
  const resolved = s.inquiries.filter((i) => i.resolvedAt && i.receivedAt);
  const hours = resolved.map((i) => (new Date(i.resolvedAt!).getTime() - new Date(i.receivedAt).getTime()) / 3_600_000).filter((h) => h >= 0).sort((a, b) => a - b);
  const median = hours.length ? hours[Math.floor((hours.length - 1) / 2)] : undefined;
  const completed = s.tasks.filter((t) => t.done && within(t.completedAt, 7, now));
  const overdue = s.tasks.filter((t) => !t.done && new Date(t.due).getTime() < now && new Date(t.due).toDateString() !== new Date(now).toDateString());
  const visits = s.appointments.filter((a) => a.kind === 'visit' && a.status !== 'cancelled');
  const requested = visits.filter((a) => a.status === 'requested');
  return [
    { id: 'inq_7d', label: 'New inquiries, last 7 days', value: { kind: 'number', value: recent.length }, definition: 'Inquiries received in the last 7 days, any source.', source: 'Inquiries' },
    {
      id: 'time_to_link',
      label: 'Median time to identify',
      value: median === undefined ? { kind: 'unknown', why: 'No inquiry has been linked to a person yet.' } : { kind: 'number', value: Math.round(median * 10) / 10, unit: 'h' },
      definition: 'Median hours from an inquiry arriving to it being associated with, or creating, a person record.',
      source: 'Inquiries',
    },
    { id: 'done_7d', label: 'Follow-ups completed, last 7 days', value: { kind: 'number', value: completed.length }, definition: 'Tasks marked done in the last 7 days.', source: 'Tasks & follow-ups' },
    { id: 'overdue', label: 'Overdue follow-ups now', value: { kind: 'number', value: overdue.length }, definition: 'Open tasks whose due time passed before today.', source: 'Tasks & follow-ups' },
    { id: 'requested', label: 'Visit requests awaiting confirmation', value: { kind: 'number', value: requested.length }, definition: 'Visit requests the practice system has not confirmed.', source: 'Practice system', simulated: true },
    {
      id: 'show_rate',
      label: 'Visit show rate',
      value: { kind: 'unknown', why: 'The practice system does not send attendance in PX-01.' },
      definition: 'Share of confirmed visits where the patient attended.',
      source: 'Practice system',
      simulated: true,
    },
  ];
}

/** Follow-ups completed per day for the last `days` days, oldest first. */
export function completedByDay(s: BusinessState, days = 7, now = new Date()): { day: Date; count: number }[] {
  const out: { day: Date; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const count = s.tasks.filter((t) => t.done && t.completedAt && new Date(t.completedAt).toDateString() === d.toDateString()).length;
    out.push({ day: d, count });
  }
  return out;
}

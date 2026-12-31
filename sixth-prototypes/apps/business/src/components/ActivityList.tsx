import { Link } from 'react-router-dom';
import { Icon, type IconName } from '@px/design-system';
import type { Activity, ActivityKind } from '../data/types';
import { fmtDateTime } from './Page';

export const KIND_META: Record<ActivityKind, { label: string; icon: IconName }> = {
  inquiry: { label: 'Inquiry', icon: 'inbox' },
  customer: { label: 'Record', icon: 'user' },
  task: { label: 'Follow-up', icon: 'check' },
  schedule: { label: 'Schedule', icon: 'calendar' },
  note: { label: 'Note', icon: 'edit' },
  config: { label: 'Configuration', icon: 'admin' },
  sixth: { label: 'Sixth', icon: 'sparkle' },
};

export function ActivityList({ items, label, nameOf }: { items: Activity[]; label: string; nameOf?: (id?: string) => string | undefined }) {
  if (!items.length) return <p className="py-3 text-body text-muted">No activity yet.</p>;
  return (
    <ol aria-label={label} className="flex flex-col">
      {items.map((a) => {
        const meta = KIND_META[a.kind] ?? KIND_META.note;
        const who = nameOf?.(a.customerId);
        return (
          <li key={a.id} className="grid grid-cols-[28px_1fr] gap-x-3 border-b border-line py-2.5 last:border-b-0">
            <span className="mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-elevated text-muted">
              <Icon name={meta.icon} size={14} />
            </span>
            <div className="min-w-0">
              <p className="text-body text-ink">{a.text}</p>
              <p className="mt-0.5 text-caption text-muted">
                <span className="font-mono tabular">{fmtDateTime.format(new Date(a.at))}</span> · {a.actor}
                {who && a.customerId && (
                  <>
                    {' · '}
                    <Link to={`/customers/${a.customerId}`} className="font-medium text-accent underline-offset-2 hover:underline">
                      {who}
                    </Link>
                  </>
                )}{' '}
                · {meta.label}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

import type { ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { Avatar, Badge, Skeleton, StatusDot } from '@/components/ui/primitives';
import { SyncChip } from '@/components/ui/states';
import { ConsentBadge, TypeBadge } from '@/components/contact-bits';
import { LOCATIONS } from '@/lib/config';
import { useSession } from '@/lib/session';
import { fullName, initials, relTime } from '@/lib/format';
import type { Contact } from '@/lib/types';
import { cn } from '@/lib/cn';

/**
 * D04-3 record header (Figma `406:169`): avatar, name, tags, an optional
 * association slot, then the contact grid. `association` renders between the
 * tags and the grid; it is empty unless an inquiry has been linked.
 */
export function RecordHeader({
  contact,
  compact = false,
  association,
}: {
  contact: Contact;
  compact?: boolean;
  association?: ReactNode;
}) {
  const overdueNote = contact.statusNote?.toLowerCase().includes('overdue');
  const { availableLocations = [] } = useSession();
  const location =
    availableLocations.find((l) => l.id === contact.locationId) ??
    LOCATIONS.find((l) => l.id === contact.locationId);
  const contactFacts = [
    { icon: <Icon.phone size={14} />, label: 'Phone', value: contact.phone },
    { icon: <Icon.mail size={14} />, label: 'Email', value: contact.email },
    { icon: <Icon.pin size={14} />, label: 'Location', value: location?.name ?? 'Unassigned' },
  ];

  return (
    <section aria-label="Record summary" className={cn('card flex flex-col gap-4', compact ? 'p-4' : 'p-5')}>
      <div className="flex items-start gap-4">
        <Avatar initials={initials(contact)} size={compact ? 48 : 56} />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-bold text-ink-pri">{fullName(contact)}</h2>
          <ul aria-label="Tags" className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <li>
              <TypeBadge type={contact.type} />
            </li>
            {contact.insurance && (
              <li>
                <Badge>Insurance: {contact.insurance}</Badge>
              </li>
            )}
            <li>
              <ConsentBadge consent={contact.consent} />
            </li>
          </ul>
          {(contact.statusNote || contact.eaglesoftId) && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
              {contact.statusNote && (
                <span className={cn('flex items-center gap-1.5 font-medium', overdueNote ? 'text-bad-text' : 'text-warn-text')}>
                  <StatusDot tone={overdueNote ? 'red' : 'amber'} />
                  {contact.statusNote}
                </span>
              )}
              {contact.eaglesoftId && (
                <SyncChip label={`Eaglesoft ${contact.eaglesoftId} · ${relTime(contact.syncedAt)}`} />
              )}
            </div>
          )}
        </div>
      </div>

      {association}

      <dl className={cn('grid gap-2.5', compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3')}>
        {contactFacts.map((f) => (
          <div key={f.label} className="min-w-0 rounded-xl bg-elev px-3.5 py-3">
            <dt className="flex items-center gap-1.5 text-xs text-ink-sec">
              <span aria-hidden className="text-ink-ter">
                {f.icon}
              </span>
              {f.label}
            </dt>
            <dd className="mt-1 truncate text-sm font-semibold text-ink-pri" title={f.value}>
              {f.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Loading shape of the record: header, contact grid and tab row placeholders. */
export function RecordSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading record" className="flex flex-col gap-5">
      <div className={cn('card flex flex-col gap-4', compact ? 'p-4' : 'p-5')}>
        <div className="flex items-start gap-4">
          <Skeleton className="h-14 w-14 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2 pt-1">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-4 w-60" />
          </div>
        </div>
        <div className={cn('grid gap-2.5', compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3')}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[62px] w-full rounded-xl" />
          ))}
        </div>
      </div>
      <div className="flex gap-4 border-b border-line pb-2.5">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-4 w-16" />
        ))}
      </div>
    </div>
  );
}

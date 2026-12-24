import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons';
import { Button } from '@/components/ui/primitives';
import { WriteStatus } from '@/components/ui/WriteStatus';
import { useAssociations, useContactsData, useUnlinkAssociation } from '@/lib/data';
import { PermissionError } from '@/lib/backend';
import { describeAsync } from '@/lib/writeState';
import { fullName } from '@/lib/format';
import type { Association, Contact, ID } from '@/lib/types';

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function label(a: Association, contactId: ID, byId: Map<ID, Contact>) {
  if (a.personId === contactId) {
    const inquiry = byId.get(a.inquiryId);
    return {
      text: `Linked to inquiry from ${shortDate(inquiry?.createdAt ?? a.createdAt)}`,
      to: a.inquiryId,
    };
  }
  const person = byId.get(a.personId);
  return { text: `Linked to ${person ? fullName(person) : 'an existing person'}`, to: a.personId };
}

/**
 * D04-3 association badge: shows that this record is linked to another one,
 * that the link is an association and not a merge, and lets the user undo it.
 */
export function AssociationBadges({ contactId }: { contactId: ID }) {
  const { associations } = useAssociations(contactId);
  const { contacts } = useContactsData('all');
  const { unlink, isPending, error } = useUnlinkAssociation();
  const [pendingId, setPendingId] = useState<ID | null>(null);
  const [removed, setRemoved] = useState(false);

  const byId = new Map(contacts.map((c) => [c.id, c]));

  async function onUnlink(id: ID) {
    setRemoved(false);
    setPendingId(id);
    try {
      await unlink(id);
      setRemoved(true);
    } catch {
      /* the link is unchanged; the status region says so */
    } finally {
      setPendingId(null);
    }
  }

  const state = describeAsync({
    isPending,
    error,
    succeeded: removed,
    isPermission: error instanceof PermissionError,
    messages: {
      submitting: 'Unlinking…',
      success: 'Link removed · both records kept',
      error: 'Couldn’t unlink — the link is unchanged. Retry.',
      permissionDenied: 'Unlinking needs authorization — enforced server-side.',
    },
  });

  if (associations.length === 0 && state.status === 'idle') return null;

  return (
    <div className="flex flex-col gap-1.5">
      {associations.map((a) => {
        const { text, to } = label(a, contactId, byId);
        return (
          <div
            key={a.id}
            role="group"
            aria-label="Association"
            className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 self-start rounded-full border border-accent/30 bg-accent-subtle py-1 pl-3 pr-1 text-xs"
          >
            <Icon.link size={13} className="text-accent" aria-hidden />
            <Link to={`/patients/${to}`} className="font-semibold text-accent hover:underline">
              {text}
            </Link>
            <span className="text-ink-sec">· associated, not merged ·</span>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2"
              loading={pendingId === a.id}
              loadingLabel="Unlinking…"
              aria-label={`Unlink: ${text}`}
              onClick={() => void onUnlink(a.id)}
            >
              Unlink
            </Button>
          </div>
        );
      })}
      <WriteStatus state={state} className="text-xs" />
    </div>
  );
}

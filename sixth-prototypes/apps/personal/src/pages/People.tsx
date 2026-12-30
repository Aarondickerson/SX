import { useState, type FormEvent } from 'react';
import { Avatar, Button, Checkbox, ConfirmDialog, DeferredNote, Field, Icon, Input, Page, PageHeader, PermissionNote, SectionHeading, Segmented, SimulatedTag, Status, useAnnouncer, Grid, GridItem } from '@px/design-system';
import { can, roleLabel } from '../config/capabilities';
import { approveEdit, declineEdit, hubs as hubsCol, isAdult, members, patch, personalStore, records, setHubMembers, usePersonal } from '../data/store';
import { describeChanges } from '../hub/recordUi';
import type { HouseholdRole, Member } from '../data/types';
import { useMe, usePersonalShell } from '../shell/PersonalShell';
import { decisions } from '../ui/Page';

const fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

/** Household collaboration (P02-D04, P06-D03): direct invites, roles, private records, share and revoke. */
export function PeoplePage() {
  const me = useMe();
  const { askSixth } = usePersonalShell();
  const { announce } = useAnnouncer();
  const s = usePersonal((x) => x);
  const [inv, setInv] = useState({ name: '', via: 'email' as 'email' | 'phone', contact: '', role: 'adult' as HouseholdRole });
  const [err, setErr] = useState<string>();
  const [removing, setRemoving] = useState<Member | null>(null);
  const [cancelling, setCancelling] = useState<Member | null>(null);
  const mayInvite = can(me, 'household.invite');
  const mayManage = can(me, 'household.write');
  const householdHubs = s.hubs.filter((h) => h.context === 'household' && (h.ownerId === me.id || h.memberIds.includes(me.id)));
  const myPrivate = s.records.filter((r) => r.ownerId === me.id && r.private).length;
  const sharedWithMe = s.records.filter((r) => r.ownerId !== me.id && !r.private && r.sharedWith.includes(me.id));
  const pending = isAdult(me)
    ? s.records.filter((r) => r.pendingApproval || r.pendingEdit)
    : s.records.filter((r) => (r.pendingApproval && r.ownerId === me.id) || r.pendingEdit?.by === me.id);
  const [revoke, setRevoke] = useState<{ hubId: string; memberId: string } | null>(null);

  const invite = (e: FormEvent) => {
    e.preventDefault();
    const ok = inv.role === 'child' || (inv.via === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inv.contact) : /^[\d\s()+-]{7,}$/.test(inv.contact));
    if (!inv.name.trim()) return setErr('Add their name.');
    if (!ok) return setErr(inv.via === 'email' ? 'Enter an email like sam@example.test.' : 'Enter a phone number like 555-0142.');
    setErr(undefined);
    const child = inv.role === 'child';
    members.create({ name: inv.name.trim(), role: inv.role, status: child ? 'active' : 'invited', invitedVia: child ? undefined : inv.via, contact: child ? undefined : inv.contact.trim(), invitedAt: new Date().toISOString(), simulated: child || undefined });
    announce(child ? `Added ${inv.name} as a simulated child account.` : `Invitation to ${inv.name} recorded. Simulated — no ${inv.via === 'email' ? 'email' : 'text'} was sent.`, { tone: 'good' });
    setInv({ name: '', via: 'email', contact: '', role: 'adult' });
  };

  const accept = (m: Member) => {
    members.update(m.id, { status: 'active' });
    for (const h of personalStore.getState().hubs.filter((x) => x.context === 'household' && x.ownerId === me.id)) setHubMembers(h, [...h.memberIds, m.id]);
    announce(`${m.name} joined (simulated acceptance). They can see your household Hubs, not your private records.`, { tone: 'good' });
  };

  const removeMember = (m: Member) => {
    const st = personalStore.getState();
    for (const h of st.hubs) if (h.memberIds.includes(m.id)) hubsCol.update(h.id, { memberIds: h.memberIds.filter((x) => x !== m.id) });
    for (const r of st.records) if (r.sharedWith.includes(m.id) || r.assigneeId === m.id) records.update(r.id, { sharedWith: r.sharedWith.filter((x) => x !== m.id), assigneeId: r.assigneeId === m.id ? undefined : r.assigneeId });
    members.remove(m.id);
    if (st.actingId === m.id) patch({ actingId: st.members[0].id });
    announce(`${m.name} removed. Their access is revoked.`);
  };

  const toggleHubMember = (hubId: string, memberId: string, on: boolean) => {
    if (!on) return setRevoke({ hubId, memberId });
    const h = personalStore.getState().hubs.find((x) => x.id === hubId)!;
    setHubMembers(h, [...h.memberIds, memberId]);
    announce(`${s.members.find((m) => m.id === memberId)?.name} can now see ${h.name} and its shared records.`, { tone: 'good' });
  };

  const revokeHub = s.hubs.find((h) => h.id === revoke?.hubId);
  const revokeName = s.members.find((m) => m.id === revoke?.memberId)?.name.split(' ')[0] ?? '';

  return (
    <Page>
      <PageHeader
        eyebrow="People & sharing"
        title="Your household"
        description="Invite people directly by email or phone. Household Hubs are shared with the people in them; private records stay yours. There is no public profile, search, feed or messaging."
        meta={decisions(['P02-D04', 'P06-D03', 'P04-D05'])}
        actions={<SimulatedTag>Invites are simulated</SimulatedTag>}
      />

      <section aria-labelledby="mem-h">
        <SectionHeading id="mem-h" title="Members" />
        <ul role="list" className="mt-3 divide-y divide-line rounded-card border border-line bg-surface">
          {s.members.map((m) => (
            <li key={m.id} aria-label={m.name} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Avatar name={m.name} size={34} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                  {m.name} {m.id === me.id && <span className="text-xs font-normal text-muted">(you)</span>}
                  {m.simulated && <SimulatedTag>Simulated child</SimulatedTag>}
                </div>
                <div className="text-xs text-muted">
                  <span className="capitalize">{roleLabel(m)}</span>
                  {m.status === 'invited' ? ` · invited by ${m.invitedVia} ${m.contact ? `(${m.contact})` : ''}${m.invitedAt ? ` on ${fmt.format(new Date(m.invitedAt))}` : ''}` : ''}
                </div>
              </div>
              {m.status === 'invited' ? <Status tone="warn">Invited</Status> : <Status tone="good">Active</Status>}
              {mayManage && m.role !== 'owner' && m.id !== me.id && (
                <div className="flex flex-wrap gap-1">
                  {m.status === 'invited' ? (
                    <>
                      <Button size="sm" variant="quiet" onClick={() => { members.update(m.id, { invitedAt: new Date().toISOString() }); announce(`Invitation to ${m.name} re-recorded. Simulated — nothing was sent.`); }}>
                        Resend
                      </Button>
                      <Button size="sm" variant="quiet" onClick={() => setCancelling(m)}>
                        Cancel invite
                      </Button>
                      <Button size="sm" onClick={() => accept(m)}>
                        Simulate acceptance
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" variant="quiet" icon="trash" onClick={() => setRemoving(m)} aria-label={`Remove ${m.name}`}>
                        Remove
                      </Button>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <Grid>
        <GridItem span={{ md: 8, lg: 6 }}>
          <section aria-labelledby="inv-h">
            <SectionHeading id="inv-h" title="Invite someone" />
            {mayInvite ? (
              <form onSubmit={invite} noValidate className="mt-3 flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
                <Field label="Name" error={err}>
                  {(p) => <Input {...p} value={inv.name} onChange={(e) => setInv({ ...inv, name: e.target.value })} placeholder="Sam Rivera" />}
                </Field>
                <Segmented
                  label="Role"
                  value={inv.role}
                  onChange={(v) => setInv({ ...inv, role: v })}
                  options={[
                    { value: 'adult', label: 'Adult' },
                    { value: 'child', label: 'Child (simulated)' },
                  ]}
                />
                {inv.role === 'adult' ? (
                  <>
                    <Segmented
                      label="Invite by"
                      value={inv.via}
                      onChange={(v) => setInv({ ...inv, via: v })}
                      options={[
                        { value: 'email', label: 'Email', icon: 'inbox' },
                        { value: 'phone', label: 'Phone', icon: 'phone' },
                      ]}
                    />
                    <Field label={inv.via === 'email' ? 'Email' : 'Phone'} hint="Use made-up contact details. Nothing is sent.">
                      {(p) => <Input {...p} value={inv.contact} onChange={(e) => setInv({ ...inv, contact: e.target.value })} placeholder={inv.via === 'email' ? 'sam@example.test' : '555-0142'} />}
                    </Field>
                  </>
                ) : (
                  <p className="text-caption text-muted">A simulated child account has no email, phone or login. They can add to shared Hubs; an adult approves first. They can’t invite people or manage billing.</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" icon="plus">
                    {inv.role === 'child' ? 'Add simulated child' : 'Record invitation'}
                  </Button>
                  <Button variant="quiet" icon="sparkle" onClick={() => askSixth('Invite Rosa to the household')}>
                    Ask Sixth to invite
                  </Button>
                </div>
              </form>
            ) : (
              <div className="mt-3">
                <PermissionNote role={roleLabel(me)} what="Inviting people" />
              </div>
            )}
          </section>
        </GridItem>

        <GridItem span={{ md: 8, lg: 6 }}>
          <section aria-labelledby="share-h">
            <SectionHeading id="share-h" title="Who sees each household Hub" />
            {householdHubs.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No household Hubs yet. Make a Hub “Household” in its settings to share it.</p>
            ) : (
              <ul role="list" className="mt-3 flex flex-col gap-3">
                {householdHubs.map((h) => (
                  <li key={h.id} className="rounded-card border border-line bg-surface p-3" aria-label={`Sharing for ${h.name}`}>
                    <div className="text-sm font-medium text-ink">{h.name}</div>
                    <div className="mt-1 flex flex-wrap gap-x-4">
                      {s.members
                        .filter((m) => m.status === 'active')
                        .map((m) => (
                          <Checkbox
                            key={m.id}
                            checked={m.id === h.ownerId || h.memberIds.includes(m.id)}
                            disabled={!mayManage || m.id === h.ownerId}
                            onChange={(v) => toggleHubMember(h.id, m.id, v)}
                            label={`${m.name.split(' ')[0]}${m.id === h.ownerId ? ' (owner)' : ''}`}
                          />
                        ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 flex items-center gap-2 text-caption text-ink-strong">
              <Icon name="lock" size={15} className="text-muted" /> {myPrivate} of your records are private and never shared, even inside household Hubs.
            </p>
          </section>
        </GridItem>
      </Grid>

      {pending.length > 0 && (
        <section aria-labelledby="pend-h">
          <SectionHeading id="pend-h" title={isAdult(me) ? 'Waiting for approval' : 'Waiting for an adult'} />
          <ul role="list" className="mt-3 flex flex-col gap-2">
            {pending.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-input border border-line bg-surface px-3 py-3">
                <span className="flex-1 text-sm text-ink">
                  {r.title}{' '}
                  <span className="text-xs text-muted">
                    · {r.pendingEdit ? `change from ${s.members.find((m) => m.id === r.pendingEdit!.by)?.name}: ${describeChanges(r, r.pendingEdit.changes)}` : `from ${s.members.find((m) => m.id === r.ownerId)?.name}`}
                  </span>
                </span>
                {isAdult(me) ? (
                  <>
                    <Button size="sm" variant="quiet" onClick={() => { if (r.pendingEdit) declineEdit(r); else records.remove(r.id); announce(`Declined: ${r.title}`); }}>
                      Decline
                    </Button>
                    <Button size="sm" variant="primary" onClick={() => { if (r.pendingEdit) approveEdit(r); else records.update(r.id, { pendingApproval: false }); announce(`Approved: ${r.title}`, { tone: 'good' }); }}>
                      Approve
                    </Button>
                  </>
                ) : (
                  <Status tone="warn">Pending</Status>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="swm-h">
        <SectionHeading id="swm-h" title="Shared with you" />
        {sharedWithMe.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nothing shared with you yet.</p>
        ) : (
          <ul role="list" className="mt-3 grid gap-1 sm:grid-cols-2">
            {sharedWithMe.slice(0, 12).map((r) => (
              <li key={r.id} className="text-caption text-ink-strong">
                {r.title} <span className="text-muted">· {s.members.find((m) => m.id === r.ownerId)?.name.split(' ')[0]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Not in Personal" className="flex flex-col gap-1">
        <DeferredNote feature="Public profiles, discovery, feeds and messaging" phase="never in Personal (P02-D04)" />
        <DeferredNote feature="Real email or SMS delivery of invitations" phase="a later phase with a delivery provider" />
      </section>

      <ConfirmDialog
        open={!!revoke}
        title={`Revoke ${revokeName}’s access to ${revokeHub?.name ?? ''}?`}
        description="They will no longer see this Hub or its shared records. Their own records are not deleted, and you can add them back later."
        confirmLabel="Revoke access"
        tone="danger"
        onCancel={() => setRevoke(null)}
        onConfirm={() => {
          if (revokeHub && revoke) {
            setHubMembers(revokeHub, revokeHub.memberIds.filter((x) => x !== revoke.memberId));
            announce(`Revoked ${revokeName}’s access to ${revokeHub.name}.`);
          }
          setRevoke(null);
        }}
      />
      <ConfirmDialog
        open={!!removing}
        title={`Remove ${removing?.name ?? ''}?`}
        description="They lose access to every household Hub and anything shared with them. Records they created stay with the household."
        confirmLabel="Remove"
        tone="danger"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) removeMember(removing);
          setRemoving(null);
        }}
      />
      <ConfirmDialog
        open={!!cancelling}
        title={`Cancel the invitation to ${cancelling?.name ?? ''}?`}
        description="The pending invitation is withdrawn. Nothing was ever sent."
        confirmLabel="Cancel invitation"
        tone="danger"
        onCancel={() => setCancelling(null)}
        onConfirm={() => {
          if (cancelling) members.remove(cancelling.id);
          announce(`Invitation to ${cancelling?.name} cancelled.`);
          setCancelling(null);
        }}
      />
    </Page>
  );
}

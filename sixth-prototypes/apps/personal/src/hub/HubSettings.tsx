import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Checkbox, ConfirmDialog, Drawer, Field, Input, Segmented, Select, useAnnouncer } from '@px/design-system';
import { LIBRARY, viewsFor } from '../config/library';
import { firstName, hubRemovalPlan, hubs, isAdult, removeHubAs, setHubMembers, usePersonal } from '../data/store';
import type { CapabilityKey, Hub, Member, ViewKind } from '../data/types';

const VIEW_LABEL: Record<ViewKind, string> = { list: 'List', board: 'Board', calendar: 'Calendar', agenda: 'Agenda', widget: 'Widget' };

/** Configure / edit / remove a Hub (brief 8C). Removing and revoking both ask first; other members' records are never deleted. */
export function HubSettings({ hub, me, open, onClose }: { hub: Hub; me: Member; open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { announce } = useAnnouncer();
  const people = usePersonal((s) => s.members.filter((m) => m.status === 'active'));
  const plan = usePersonal((s) => hubRemovalPlan(s, me, hub));
  const s = usePersonal((x) => x);
  const [d, setD] = useState(hub);
  const [confirm, setConfirm] = useState(false);
  const [revoking, setRevoking] = useState<string[] | null>(null);
  const [err, setErr] = useState<string>();
  useEffect(() => setD(hub), [hub, open]);
  const canManage = hub.ownerId === me.id || (hub.context === 'household' && isAdult(me));

  const nextMembers = d.context === 'household' ? Array.from(new Set([hub.ownerId, ...d.memberIds])) : [hub.ownerId];
  const willRevoke = hub.memberIds.filter((m) => m !== hub.ownerId && !nextMembers.includes(m));

  const save = (confirmed = false) => {
    if (!d.name.trim()) return setErr('Give the Hub a name.');
    if (!d.capabilities.length) return setErr('Keep at least one capability.');
    if (willRevoke.length && !confirmed) return setRevoking(willRevoke);
    const views = viewsFor(d.capabilities);
    hubs.update(hub.id, { name: d.name.trim(), capabilities: d.capabilities, context: d.context, view: views.includes(d.view) ? d.view : 'list' });
    const { removed, added } = setHubMembers({ ...hub, context: d.context }, d.context === 'household' ? nextMembers : []);
    if (d.context === 'personal') hubs.update(hub.id, { memberIds: [] });
    announce(
      removed.length ? `Saved. Access revoked for ${removed.length} ${removed.length === 1 ? 'person' : 'people'}.` : added.length ? `Saved. Shared records are now shared with ${added.map((id) => firstName(s, id)).join(', ')}.` : 'Hub saved.',
      { tone: 'good' },
    );
    setRevoking(null);
    onClose();
  };

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        title="Hub settings"
        width={440}
        footer={
          <div className="flex w-full items-center justify-between">
            {canManage && hub.ownerId === me.id ? (
              <Button variant="danger" size="sm" icon="trash" onClick={() => setConfirm(true)}>
                Remove Hub
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="quiet" onClick={onClose}>
                Cancel
              </Button>
              {canManage && (
                <Button variant="primary" onClick={() => save()}>
                  Save
                </Button>
              )}
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-5">
          {!canManage && <p className="text-sm text-muted">Only the Hub’s owner or an adult can change it.</p>}
          <Field label="Name" error={err}>
            {(p) => <Input {...p} value={d.name} disabled={!canManage} onChange={(e) => setD({ ...d, name: e.target.value })} />}
          </Field>
          <fieldset>
            <legend className="text-caption font-medium text-ink-strong">Capabilities</legend>
            <div className="mt-1 grid grid-cols-1 sm:grid-cols-2">
              {LIBRARY.map((c) => (
                <Checkbox
                  key={c.key}
                  checked={d.capabilities.includes(c.key)}
                  disabled={!canManage || c.availability === 'later'}
                  onChange={(v) => setD({ ...d, capabilities: v ? [...d.capabilities, c.key as CapabilityKey] : d.capabilities.filter((x) => x !== c.key) })}
                  label={`${c.label}${c.availability === 'later' ? ' (later)' : c.availability === 'simulated' ? ' (simulated)' : ''}`}
                />
              ))}
            </div>
            <p className="text-xs text-muted">Removing a capability hides its records’ type from new items; existing records stay.</p>
          </fieldset>
          <Field label="Default view">
            {(p) => (
              <Select {...p} value={d.view} disabled={!canManage} onChange={(e) => setD({ ...d, view: e.target.value as ViewKind })}>
                {viewsFor(d.capabilities).map((v) => (
                  <option key={v} value={v}>
                    {VIEW_LABEL[v]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-caption font-medium text-ink-strong">Who it’s for</span>
            <Segmented
              label="Who it’s for"
              value={d.context}
              onChange={(v) => canManage && setD({ ...d, context: v, memberIds: v === 'household' ? people.map((m) => m.id) : [] })}
              options={[
                { value: 'personal', label: 'Just me' },
                { value: 'household', label: 'Household' },
              ]}
            />
            {d.context === 'household' && (
              <div role="group" aria-label="Hub members">
                {people.map((m) => (
                  <Checkbox
                    key={m.id}
                    checked={m.id === hub.ownerId || d.memberIds.includes(m.id)}
                    disabled={!canManage || m.id === hub.ownerId}
                    onChange={(v) => setD({ ...d, memberIds: v ? [...d.memberIds, m.id] : d.memberIds.filter((x) => x !== m.id) })}
                    label={`${m.name}${m.id === hub.ownerId ? ' (owner)' : ''}${m.simulated ? ' (simulated child)' : ''}`}
                  />
                ))}
                <p className="text-xs text-muted">Unchecking someone revokes their access to this Hub and its shared records (you’ll be asked first). Adding someone shares the Hub’s shared records with them. Private records never change.</p>
              </div>
            )}
          </div>
        </div>
      </Drawer>
      <ConfirmDialog
        open={confirm}
        title={`Remove ${hub.name}?`}
        description={
          plan.othersKeep
            ? `Deletes your ${plan.mine} record${plan.mine === 1 ? '' : 's'} in ${hub.name} and takes it off your Hubs. Records other members added are not deleted: ${hub.name} stays for them${plan.newOwner ? `, and ${plan.newOwner.name.split(' ')[0]} becomes its owner` : ''}.`
            : `Deletes ${hub.name} and your ${plan.mine} record${plan.mine === 1 ? '' : 's'} in it. No one else has records here. Load the demo household to restore the samples.`
        }
        confirmLabel={plan.othersKeep ? 'Remove from my Hubs' : 'Remove Hub'}
        tone="danger"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          const out = removeHubAs(me, hub);
          setConfirm(false);
          onClose();
          announce(out.othersKeep ? `Removed ${hub.name} from your Hubs. Other members’ records stay with them.` : `Removed ${hub.name}.`);
          navigate('/library');
        }}
      />
      <ConfirmDialog
        open={!!revoking}
        title={`Revoke access for ${(revoking ?? []).map((id) => firstName(s, id)).join(', ')}?`}
        description={`They will no longer see ${hub.name} or its shared records. Their own records are not deleted, and you can add them back later.`}
        confirmLabel="Revoke access"
        tone="danger"
        onCancel={() => setRevoking(null)}
        onConfirm={() => save(true)}
      />
    </>
  );
}

export { VIEW_LABEL };

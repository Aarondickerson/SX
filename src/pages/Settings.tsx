import { Page, PageHeader } from '@/components/PageHeader';
import { Button, Card, Segmented, Toggle } from '@/components/ui/primitives';
import { Icon } from '@/components/icons';
import { useState } from 'react';
import { useSession } from '@/lib/session';
import { storeApi } from '@/lib/useStore';
import { ROLES } from '@/lib/config';
import { AVAILABLE_MODULES } from '@/lib/config';

type SettingsTab = 'workspace' | 'modules' | 'data';

export default function Settings() {
  const { user } = useSession();
  const [confirm, setConfirm] = useState(false);
  const [tab, setTab] = useState<SettingsTab>('workspace');

  return (
    <Page className="max-w-[820px]">
      <PageHeader
        title="Settings"
        subtitle="Workspace, roles, modules and demo data."
        actions={
          <Segmented
            label="Settings sections"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'workspace', label: 'Workspace' },
              { value: 'modules', label: 'Modules' },
              { value: 'data', label: 'Demo data' },
            ]}
          />
        }
      />

      <div className="flex flex-col gap-5">
        {tab === 'workspace' && (
        <Card className="p-5">
          <h2 className="mb-3 font-display text-lg font-bold text-ink-pri">Workspace</h2>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="eyebrow mb-1">Tenant</dt>
              <dd className="text-ink-pri">Woodlands Family Dental</dd>
            </div>
            <div>
              <dt className="eyebrow mb-1">Product</dt>
              <dd className="text-ink-pri">WFD Connect · powered by SX Core</dd>
            </div>
            <div>
              <dt className="eyebrow mb-1">Signed in as</dt>
              <dd className="text-ink-pri">{user?.name} · {user ? ROLES[user.role].label : ''}</dd>
            </div>
            <div>
              <dt className="eyebrow mb-1">Locations</dt>
              <dd className="text-ink-pri">Creekside · Research Forest · West University</dd>
            </div>
          </dl>
        </Card>
        )}

        {tab === 'modules' && (
        <Card className="p-5">
          <h2 className="mb-3 font-display text-lg font-bold text-ink-pri">Modules</h2>
          <div className="divide-y divide-soft">
            {Object.entries(AVAILABLE_MODULES).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between py-2.5">
                <span className="text-sm capitalize text-ink-pri">{k}</span>
                <Toggle checked={v} onChange={() => {}} />
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-ter">Module toggles are enforced server-side in production. Insurance & Payments stays off until discovery gates pass.</p>
        </Card>
        )}

        {tab === 'data' && (
        <Card className="p-5">
          <h2 className="mb-1 font-display text-lg font-bold text-ink-pri">Demo data</h2>
          <p className="mb-4 text-sm text-ink-sec">All records are synthetic. Reset to restore the original demo fixtures.</p>
          {confirm ? (
            <div className="flex items-center gap-2.5">
              <Button variant="danger" leading={<Icon.refresh size={16} />} onClick={() => { storeApi.reset(); setConfirm(false); }}>
                Yes, reset everything
              </Button>
              <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
            </div>
          ) : (
            <Button variant="secondary" leading={<Icon.refresh size={16} />} onClick={() => setConfirm(true)}>
              Reset demo data
            </Button>
          )}
        </Card>
        )}
      </div>
    </Page>
  );
}

import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Page, PageHeader } from '@/components/PageHeader';
import { Badge, Button, Card, StatusDot } from '@/components/ui/primitives';
import { Icon } from '@/components/icons';
import { useDb } from '@/lib/useStore';
import { useSession } from '@/lib/session';
import { useThemeColors } from '@/lib/useThemeColors';
import { scopedContacts } from '@/lib/selectors';
import { money } from '@/lib/format';
import type { Campaign, CampaignChannel, CampaignStatus } from '@/lib/types';
import { cn } from '@/lib/cn';

const channelMeta: Record<CampaignChannel, { label: string; icon: keyof typeof Icon; tone: 'accent' | 'green' | 'amber' }> = {
  sms: { label: 'SMS blast', icon: 'phone', tone: 'green' },
  email: { label: 'Email', icon: 'mail', tone: 'accent' },
  google_ads: { label: 'Google Ads', icon: 'search', tone: 'amber' },
  meta_ads: { label: 'Meta Ads', icon: 'growth', tone: 'accent' },
};

const statusTone: Record<CampaignStatus, 'green' | 'amber' | 'neutral' | 'accent'> = {
  running: 'green',
  scheduled: 'amber',
  draft: 'neutral',
  completed: 'neutral',
  paused: 'amber',
};

function CampaignRow({ c }: { c: Campaign }) {
  const m = channelMeta[c.channel];
  const IconCmp = Icon[m.icon];
  return (
    <div className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-elev/40">
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', m.tone === 'green' ? 'bg-good/15 text-good' : m.tone === 'amber' ? 'bg-warn/15 text-warn' : 'bg-accent-subtle text-accent')}>
        <IconCmp size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-semibold text-ink-pri">{c.name}</span>
          <Badge tone={statusTone[c.status]} dot={c.status === 'running'}>
            {c.status}
          </Badge>
        </div>
        <div className="truncate text-xs text-ink-sec">{m.label} · {c.audience}</div>
      </div>
      <div className="hidden shrink-0 items-center gap-6 text-right sm:flex">
        {c.sent != null && (
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-ter">Delivered</div>
            <div className="text-sm font-semibold text-ink-pri">{c.delivered?.toLocaleString()}</div>
          </div>
        )}
        {c.replies != null && (
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-ter">Replies</div>
            <div className="text-sm font-semibold text-ink-pri">{c.replies}</div>
          </div>
        )}
        {c.spend != null && (
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-ter">Spend</div>
            <div className="text-sm font-semibold text-ink-pri">{money(c.spend)}</div>
          </div>
        )}
        {c.leads != null && (
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-ter">Leads</div>
            <div className="text-sm font-semibold text-ink-pri">{c.leads}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Growth() {
  const db = useDb();
  const { locationId } = useSession();
  const t = useThemeColors();

  const campaigns = db.campaigns.filter(
    (c) => c.locationId === 'all' || locationId === 'all' || locationId == null || c.locationId === locationId,
  );
  const blasts = campaigns.filter((c) => c.channel === 'sms' || c.channel === 'email');
  const ads = campaigns.filter((c) => c.channel === 'google_ads' || c.channel === 'meta_ads');

  const totalSpend = ads.reduce((s, c) => s + (c.spend ?? 0), 0);
  const totalLeads = ads.reduce((s, c) => s + (c.leads ?? 0), 0);
  const cpl = totalLeads ? totalSpend / totalLeads : 0;

  const chartData = ads.map((c) => ({ name: c.name.split(' ').slice(0, 2).join(' '), spend: c.spend ?? 0, leads: c.leads ?? 0 }));

  const funnel = useMemo(() => {
    const cs = scopedContacts(db, locationId);
    const inquiries = cs.length;
    const qualified = cs.filter((c) => !['new'].includes(c.stage)).length;
    const booked = cs.filter((c) => ['consult_booked', 'attended', 'treatment_decision', 'closed'].includes(c.stage)).length;
    const attended = cs.filter((c) => ['attended', 'treatment_decision', 'closed'].includes(c.stage)).length;
    const accepted = cs.filter((c) => c.outcome === 'won').length;
    return [
      { label: 'Inquiries', value: inquiries },
      { label: 'Qualified', value: qualified },
      { label: 'Booked', value: booked },
      { label: 'Attended', value: attended },
      { label: 'Accepted tx', value: accepted },
    ];
  }, [db, locationId]);
  const maxFunnel = Math.max(...funnel.map((f) => f.value), 1);

  return (
    <Page className="max-w-[1120px]">
      <PageHeader
        title="Growth"
        subtitle="Text & email blasts, paid advertising, and reconciled acquisition funnel."
        actions={<Button leading={<Icon.plus size={17} />}>New campaign</Button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: '30-day ad spend', value: money(totalSpend), foot: 'Google + Meta' },
          { label: 'Attributed leads', value: String(totalLeads), foot: 'read-only from platforms' },
          { label: 'Blended cost / lead', value: money(cpl), foot: 'reported, not verified CPL' },
          { label: 'Active campaigns', value: String(campaigns.filter((c) => c.status === 'running').length), foot: 'running now' },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <div className="text-sm text-ink-sec">{k.label}</div>
            <div className="mt-1 font-display text-3xl font-bold text-ink-pri">{k.value}</div>
            <div className="mt-1.5 text-xs text-ink-ter">{k.foot}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-display text-lg font-bold text-ink-pri">Text & email blasts</h2>
            <Button size="sm" variant="secondary" leading={<Icon.plus size={15} />}>New blast</Button>
          </div>
          <div className="divide-y divide-line border-t border-line">
            {blasts.map((c) => (
              <CampaignRow key={c.id} c={c} />
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 font-display text-lg font-bold text-ink-pri">Acquisition funnel</h2>
          <p className="mb-4 text-xs text-ink-sec">Unknown & untracked shown separately — never counted as verified.</p>
          <div className="flex flex-col gap-2.5">
            {funnel.map((f) => (
              <div key={f.label}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-ink-sec">{f.label}</span>
                  <span className="font-semibold text-ink-pri">{f.value}</span>
                </div>
                <div className="h-2 rounded-full bg-elev">
                  <div className="h-2 rounded-full bg-accent-solid" style={{ width: `${(f.value / maxFunnel) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-5 p-5">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="font-display text-lg font-bold text-ink-pri">Paid advertising</h2>
          <Badge tone="neutral" dot>
            <StatusDot tone="green" /> live from platforms
          </Badge>
        </div>
        <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <div className="divide-y divide-line rounded-xl border border-line">
            {ads.map((c) => (
              <CampaignRow key={c.id} c={c} />
            ))}
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.line} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: t.inkSec, fontSize: 11 }} axisLine={{ stroke: t.line }} tickLine={false} />
                <YAxis tick={{ fill: t.inkTer, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgb(var(--accent-solid) / 0.08)' }}
                  contentStyle={{ background: t.elev, border: `1px solid ${t.line}`, borderRadius: 12, color: t.ink }}
                  formatter={(v: number, n: string) => (n === 'spend' ? money(v) : v)}
                />
                <Bar dataKey="spend" radius={[6, 6, 0, 0]}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={i % 2 ? t.accent : t.accentSolid} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-ink-ter">
          <Icon.info size={14} /> Never upload PHI or patient attributes to ad platforms. Marketing access defaults to aggregate reporting.
        </p>
      </Card>
    </Page>
  );
}

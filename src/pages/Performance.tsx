import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Page, PageHeader } from '@/components/PageHeader';
import { Badge, Card } from '@/components/ui/primitives';
import { Icon } from '@/components/icons';
import { money } from '@/lib/format';
import { useThemeColors } from '@/lib/useThemeColors';

const weeks = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'];
const production = weeks.map((w, i) => ({ w, value: 42000 + i * 2600 + (i % 2 ? 1800 : -1200) }));
const booked = weeks.map((w, i) => ({ w, booked: 58 + i * 3, attended: 50 + i * 2 }));

export default function Performance() {
  const t = useThemeColors();
  return (
    <Page className="max-w-[1120px]">
      <PageHeader
        eyebrow="Reconciled to Eaglesoft where supported"
        title="Performance"
        subtitle="Authorized production, collections and recall metrics. Advanced analytics gated."
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Production (MTD)', value: money(186400), delta: '+8.2%', good: true },
          { label: 'Collections (MTD)', value: money(171900), delta: '+5.1%', good: true },
          { label: 'Attended rate', value: '86%', delta: '+3 pts', good: true },
          { label: 'Recall due', value: '214', delta: 'needs outreach', good: false },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <div className="text-sm text-ink-sec">{k.label}</div>
            <div className="mt-1 font-display text-3xl font-bold text-ink-pri">{k.value}</div>
            <div className={`mt-1.5 text-xs ${k.good ? 'text-good-text' : 'text-warn-text'}`}>{k.delta}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 font-display text-lg font-bold text-ink-pri">Weekly production</h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={production} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
                <defs>
                  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={t.accentSolid} stopOpacity={0.5} />
                    <stop offset="100%" stopColor={t.accentSolid} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={t.line} vertical={false} />
                <XAxis dataKey="w" tick={{ fill: t.inkSec, fontSize: 11 }} axisLine={{ stroke: t.line }} tickLine={false} />
                <YAxis tick={{ fill: t.inkTer, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip
                  contentStyle={{ background: t.elev, border: `1px solid ${t.line}`, borderRadius: 12, color: t.ink }}
                  formatter={(v: number) => money(v)}
                />
                <Area type="monotone" dataKey="value" stroke={t.accent} strokeWidth={2} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 font-display text-lg font-bold text-ink-pri">Booked vs attended</h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={booked} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.line} vertical={false} />
                <XAxis dataKey="w" tick={{ fill: t.inkSec, fontSize: 11 }} axisLine={{ stroke: t.line }} tickLine={false} />
                <YAxis tick={{ fill: t.inkTer, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: t.elev, border: `1px solid ${t.line}`, borderRadius: 12, color: t.ink }} />
                <Line type="monotone" dataKey="booked" stroke={t.accent} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="attended" stroke={t.good} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-ink-sec"><span className="h-2 w-2 rounded-full bg-accent" /> Booked</span>
            <span className="flex items-center gap-1.5 text-ink-sec"><span className="h-2 w-2 rounded-full bg-good" /> Attended</span>
          </div>
        </Card>
      </div>

      <Card className="mt-5 flex items-center gap-3 p-4">
        <Icon.info size={18} className="shrink-0 text-ink-sec" />
        <p className="text-sm text-ink-sec">
          Figures reconcile to authoritative PMS reports where supported. Discrepancies are documented; unknown
          denominators return <span className="text-ink-pri">unavailable</span> rather than a guess.
        </p>
        <Badge tone="neutral" className="ml-auto">Demo data</Badge>
      </Card>
    </Page>
  );
}

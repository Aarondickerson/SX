import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AppFrame,
  BottomNav,
  Button,
  Card,
  CollapsibleNav,
  Grid,
  GridItem,
  IntelligenceDock,
  Page,
  PageHeader,
  Section,
  Segmented,
  Status,
  ThemeToggle,
  TopBar,
  useBreakpoint,
  type NavItem,
} from '@px/design-system';

const NAV: NavItem[] = [
  { key: 'today', label: 'Today', icon: 'today', to: '/preview/shell', active: true, group: 'Plan' },
  { key: 'work', label: 'Work', icon: 'work', to: '/preview/shell#work', group: 'Plan' },
  { key: 'customers', label: 'Customers', icon: 'users', to: '/preview/shell#customers', group: 'Plan' },
  { key: 'reports', label: 'Reports', icon: 'analytics', to: '/preview/shell#reports', group: 'Review' },
  { key: 'admin', label: 'Admin', icon: 'admin', to: '/preview/shell#admin', group: 'Review' },
];

/**
 * A neutral shell built only from shared primitives. Loaded in an iframe so
 * each preview gets a real viewport width and real breakpoints.
 */
export function ShellPreview() {
  const [params] = useSearchParams();
  const bp = useBreakpoint();
  const [panel, setPanel] = useState(params.get('panel') === 'open');
  const [collapsed, setCollapsed] = useState(params.get('nav') === 'collapsed' || bp === 'tablet');
  const mobile = bp === 'mobile';
  return (
    <AppFrame
      navState={mobile ? 'hidden' : collapsed ? 'collapsed' : 'expanded'}
      panelState={panel ? 'open' : 'closed'}
      sidebar={mobile ? undefined : <CollapsibleNav items={NAV} collapsed={collapsed} onCollapsedChange={setCollapsed} />}
      topbar={<TopBar start={<span className="text-sm font-semibold">Preview workspace</span>} end={<ThemeToggle />} />}
      panel={
        <IntelligenceDock open={panel} onOpenChange={setPanel} breakpoint={bp} subtitle="Today">
          <p className="text-sm text-ink-strong">Ask Sixth about today’s work. Proposals appear here for review.</p>
        </IntelligenceDock>
      }
      bottomNav={mobile ? <BottomNav items={NAV.slice(0, 4)} /> : undefined}
    >
      <Page>
        <PageHeader eyebrow="Today" title="Good morning" description="Three visits, one overdue quote." actions={<Button>New job</Button>} />
        <Section title="At a glance">
          <Grid>
            {['Visits today', 'Open jobs', 'Owed to you', 'Quotes out'].map((t, i) => (
              <GridItem key={t} span={{ sm: 2, md: 4, lg: 3 }}>
                <Card as="article" label={t}>
                  <div className="text-caption text-muted">{t}</div>
                  <div className="text-h2 tabular">{[3, 12, '$2,030', 4][i]}</div>
                </Card>
              </GridItem>
            ))}
          </Grid>
        </Section>
        <Section title="Work">
          <Grid>
            <GridItem span={{ md: 8, lg: 8 }}>
              <Card title="Today’s visits">
                {['9:00 Boiler service — Oak Lane', '13:30 Leak check — Mill Court', '16:00 Annual check — Park View'].map((v) => (
                  <div key={v} className="flex min-h-row items-center border-b border-line text-sm last:border-0">
                    {v}
                  </div>
                ))}
              </Card>
            </GridItem>
            <GridItem span={{ md: 8, lg: 4 }}>
              <Card title="Needs attention" actions={<Status tone="bad">1</Status>}>
                <p className="text-sm text-ink-strong">Harbour Rd quote is two days overdue.</p>
              </Card>
            </GridItem>
          </Grid>
        </Section>
      </Page>
    </AppFrame>
  );
}

const FRAMES = [
  { w: 390, h: 844, scale: 0.5 },
  { w: 768, h: 1024, scale: 0.4 },
  { w: 1024, h: 768, scale: 0.4 },
  { w: 1440, h: 900, scale: 0.36 },
  { w: 1920, h: 1080, scale: 0.27 },
] as const;

const FRAME_NOTE: Record<number, string> = {
  390: 'Mobile: bottom navigation; the Sixth panel opens as a bottom sheet.',
  768: 'Tablet: side navigation starts collapsed to icons.',
  1024: 'Small desktop: side navigation follows the toggle; with the panel docked, content gets its narrowest desktop column.',
  1440: 'Desktop: side navigation; the Sixth panel docks on the right.',
  1920: 'Wide desktop: the same layout with more room; content keeps its page width.',
};

export function Shells() {
  const [nav, setNav] = useState<'expanded' | 'collapsed'>('expanded');
  return (
    <Page width="full">
      <PageHeader
        eyebrow="Experience"
        title="Responsive shells"
        description="The same shell at real viewport widths. The grid follows its container, so opening the Sixth panel reflows content like a narrower window."
        actions={<Segmented label="Desktop nav" value={nav} onChange={setNav} options={[{ value: 'expanded', label: 'Nav expanded' }, { value: 'collapsed', label: 'Nav collapsed' }]} />}
      />
      {FRAMES.map((f) => (
        <Section key={f.w} title={`${f.w} px`} description={FRAME_NOTE[f.w]}>
          <div role="region" aria-label={`${f.w} px previews`} tabIndex={0} className="flex max-w-full gap-component overflow-x-auto pb-2">
            {(['closed', 'open'] as const).map((panel) => (
              <figure key={panel} className="flex shrink-0 flex-col gap-micro" data-testid={`shell-${f.w}-${panel}`}>
                <figcaption className="flex items-center justify-between gap-2 text-caption text-muted">
                  <span>
                    {f.w} px · Sixth panel {panel}
                    {f.w >= 1024 ? ` · nav ${nav}` : ''}
                  </span>
                  <a href={`/preview/shell?panel=${panel}&nav=${nav}`} target="_blank" rel="noreferrer" className="inline-flex min-h-control-sm items-center font-medium text-accent underline underline-offset-2">
                    Open full size
                  </a>
                </figcaption>
                <div className="overflow-hidden rounded-card border border-line-strong bg-bg" style={{ width: f.w * f.scale, height: f.h * f.scale }}>
                  <iframe
                    title={`Shell at ${f.w} px, Sixth panel ${panel}`}
                    src={`/preview/shell?panel=${panel}&nav=${nav}`}
                    width={f.w}
                    height={f.h}
                    tabIndex={-1}
                    className="origin-top-left border-0"
                    style={{ transform: `scale(${f.scale})` }}
                  />
                </div>
              </figure>
            ))}
          </div>
        </Section>
      ))}
    </Page>
  );
}

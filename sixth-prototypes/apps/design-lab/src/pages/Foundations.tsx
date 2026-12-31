import { Grid, GridItem, Page, PageHeader, Section } from '@px/design-system';

const COLOURS: { token: string; use: string }[] = [
  { token: 'bg', use: 'Page' },
  { token: 'surface', use: 'Cards' },
  { token: 'elevated', use: 'Hover, wells' },
  { token: 'line', use: 'Hairlines' },
  { token: 'line-strong', use: 'Strong dividers' },
  { token: 'control-border', use: 'Form-control edges, 3:1' },
  { token: 'ink', use: 'Primary text' },
  { token: 'ink-strong', use: 'Body text' },
  { token: 'muted', use: 'Secondary text' },
  { token: 'accent', use: 'Links, focus' },
  { token: 'accent-solid', use: 'Primary button' },
  { token: 'accent-subtle', use: 'Selected fill' },
  { token: 'good', use: 'Success' },
  { token: 'warn', use: 'Attention' },
  { token: 'bad', use: 'Error' },
  { token: 'ai-surface', use: 'Sixth panel' },
];

const TYPE: { cls: string; name: string; spec: string }[] = [
  { cls: 'text-display', name: 'Display', spec: '60 / 64 Bold' },
  { cls: 'text-h1', name: 'H1', spec: '40 / 46 Bold' },
  { cls: 'text-h2', name: 'H2', spec: '28 / 34 SemiBold' },
  { cls: 'text-h3', name: 'H3', spec: '20 / 26 SemiBold' },
  { cls: 'text-card-title', name: 'Card title', spec: '15 / 22 SemiBold' },
  { cls: 'text-body', name: 'Body', spec: '15 / 22' },
  { cls: 'text-caption', name: 'Caption', spec: '13 / 18' },
  { cls: 'text-micro', name: 'Micro', spec: '11 / 14' },
];

export const SPACING: { n: number; role?: string; source: 'Figma' | 'Figma (SX)' | 'Code-first' }[] = [
  { n: 4, source: 'Figma' },
  { n: 8, role: 'Micro: a metric and its sub-label', source: 'Figma' },
  { n: 12, source: 'Figma' },
  { n: 16, role: 'Component gap: gutters between related cards', source: 'Figma' },
  { n: 20, source: 'Code-first' },
  { n: 24, role: 'Card padding (comfortable)', source: 'Figma' },
  { n: 32, role: 'Section gap: between major groups', source: 'Figma' },
  { n: 40, role: 'Structural: page header and tabs to content', source: 'Code-first' },
  { n: 48, source: 'Figma (SX)' },
  { n: 64, source: 'Code-first' },
  { n: 80, source: 'Code-first' },
  { n: 96, source: 'Code-first' },
];

function ThemePane({ theme }: { theme: 'light' | 'dark' }) {
  return (
    <div data-theme={theme} data-testid={`pane-${theme}`} className="flex flex-col gap-section rounded-card border border-line bg-bg p-card text-ink">
      <div className="flex items-center justify-between">
        <h2 className="text-h3">{theme === 'light' ? 'Light' : 'Dark'}</h2>
        <span className="font-mono text-micro text-muted">data-theme="{theme}"</span>
      </div>

      <section aria-label={`Colour tokens, ${theme}`} className="flex flex-col gap-micro">
        <h3 className="text-card-title">Colour</h3>
        <ul role="list" className="grid grid-cols-3 gap-2">
          {COLOURS.map((c) => (
            <li key={c.token} className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className="h-8 w-8 shrink-0 rounded-control border border-line" style={{ background: `rgb(var(--${c.token}))` }} />
              <span className="min-w-0">
                <span className="block truncate font-mono text-micro text-ink">--{c.token}</span>
                <span className="block truncate text-micro text-muted">{c.use}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label={`Type scale, ${theme}`} className="flex flex-col gap-micro">
        <h3 className="text-card-title">Typography · Geist</h3>
        <ul role="list" className="flex flex-col gap-2">
          {TYPE.map((t) => (
            <li key={t.name} className="flex min-w-0 items-baseline justify-between gap-3 border-b border-line pb-2 last:border-0">
              <span className={`${t.cls} min-w-0 truncate`}>{t.name === 'Display' ? 'Aa Sixth' : t.name}</span>
              <span className="shrink-0 font-mono text-micro text-muted">{t.spec}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label={`Spacing scale, ${theme}`} className="flex flex-col gap-micro">
        <h3 className="text-card-title">Spacing · 4 base, 8 rhythm</h3>
        <ul role="list" className="flex flex-col gap-2">
          {SPACING.map((s) => (
            <li key={s.n} className="flex min-w-0 items-center gap-3">
              <span className="w-8 shrink-0 text-right font-mono text-micro tabular text-ink">{s.n}</span>
              <span aria-hidden="true" className="h-3 shrink-0 rounded-sm bg-accent" style={{ width: s.n * 2 }} />
              <span className="min-w-0 truncate text-micro text-muted">{s.role ?? `--space-${s.n / 4}`}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function Foundations() {
  return (
    <Page>
      <PageHeader
        eyebrow="Foundation"
        title="Tokens, type and spacing"
        description="Colour, radius and motion come from the Figma Sixth Library and win on any conflict. Spacing roles follow the founder layout guide; values Figma does not name yet are marked code-first."
      />
      <Grid label="Light and dark tokens">
        <GridItem span={{ md: 8, lg: 6 }}>
          <ThemePane theme="light" />
        </GridItem>
        <GridItem span={{ md: 8, lg: 6 }}>
          <ThemePane theme="dark" />
        </GridItem>
      </Grid>
      <Section title="Geometry and motion" description="Radius and motion durations, Figma Sixth Radius and Sixth Motion collections.">
        <Grid>
          {[
            ['Control', 'rounded-control', '6'],
            ['Input', 'rounded-input', '10'],
            ['Card', 'rounded-card', '14'],
            ['Glass', 'rounded-glass', '18 (code-only)'],
          ].map(([name, cls, v]) => (
            <GridItem key={name} span={{ sm: 2, md: 2, lg: 3 }}>
              <div className={`flex h-20 flex-col justify-end border border-line-strong bg-surface p-3 ${cls}`}>
                <span className="text-caption text-ink">{name}</span>
                <span className="font-mono text-micro text-muted">{v} px</span>
              </div>
            </GridItem>
          ))}
          {[
            ['Instant', '80 ms', 'hover, press'],
            ['Quick', '160 ms', 'fade, modal'],
            ['Standard', '240 ms', 'drawer, expand'],
            ['Calm', '360 ms', 'large, rare'],
          ].map(([name, v, use]) => (
            <GridItem key={name} span={{ sm: 2, md: 2, lg: 3 }}>
              <div className="rounded-card border border-line bg-surface p-3">
                <div className="text-caption text-ink">{name}</div>
                <div className="font-mono text-micro text-muted">
                  {v} · {use}
                </div>
              </div>
            </GridItem>
          ))}
        </Grid>
      </Section>
    </Page>
  );
}

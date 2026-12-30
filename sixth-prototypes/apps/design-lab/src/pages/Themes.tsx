import { AccentScope, Button, Card, Grid, GridItem, Page, PageHeader, Section, Status, checkAccent } from '@px/design-system';
import { ACCENTS } from '../lab-data';

/**
 * Governed personalization: only the accent group moves. Every preset is
 * checked against WCAG AA on both themes; a failing preset is shown with its
 * reasons and is not registered for Hubs.
 */
export function Themes() {
  return (
    <Page>
      <PageHeader
        eyebrow="Experience"
        title="Personalization themes"
        description="Tenants, brand kits and Sixth may change the accent group only. Ink, surfaces, severity colours and the Sixth dot never change."
      />
      {Object.entries(ACCENTS).map(([key, a]) => {
        const light = checkAccent(a.solid, 'light');
        const dark = checkAccent(a.dark.accent, 'dark');
        const ok = light.ok && dark.ok;
        return (
          <Section key={key} title={a.label} actions={<Status tone={ok ? 'good' : 'bad'}>{ok ? 'Passes AA' : 'Blocked: fails AA'}</Status>}>
            <Grid>
              {(['light', 'dark'] as const).map((t) => (
                <GridItem key={t} span={{ md: 4, lg: 6 }}>
                  <div data-theme={t} className="rounded-card bg-bg p-1">
                    <AccentScope set={a} theme={t}>
                      <Card title={`${t === 'light' ? 'Light' : 'Dark'} preview`}>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button size="sm">Primary</Button>
                          <Button size="sm" variant="secondary">
                            Secondary
                          </Button>
                          <Status tone="accent">Selected</Status>
                          <a href="#theme" className="inline-flex min-h-control-sm min-w-control-sm items-center justify-center text-sm font-medium text-accent underline underline-offset-2">
                            Link
                          </a>
                        </div>
                        {(t === 'light' ? light : dark).problems.map((p) => (
                          <p key={p} className="text-caption text-bad-text">
                            {p}
                          </p>
                        ))}
                      </Card>
                    </AccentScope>
                  </div>
                </GridItem>
              ))}
            </Grid>
          </Section>
        );
      })}
    </Page>
  );
}

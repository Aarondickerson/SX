import { expect, test, type Page } from '@playwright/test';
import { HEIGHT, PROJECTED_DENSITY, WIDTHS, record, runAll } from './checks';

/**
 * SX-DS-01 §11 layout matrix for both prototypes: 5 widths × Sixth panel
 * closed/open × representative routes. Violations are soft failures so every
 * check runs, and each result is appended to layout-report/results.jsonl for
 * the adoption lists (scripts/layout-report.mjs).
 */

const APPS = {
  business: { base: 'http://localhost:5181', routes: ['/today', '/customers', '/schedule', '/reports', '/admin/roles'] },
  personal: { base: 'http://localhost:5182', routes: ['/today', '/plan', '/hubs', '/people', '/settings'] },
} as const;

async function open(page: Page, app: keyof typeof APPS, route: string) {
  const { base } = APPS[app];
  if (app === 'personal') {
    await page.goto(`${base}/welcome`);
    await page.getByRole('button', { name: /Explore the demo household/ }).click();
    await expect(page).toHaveURL(/\/today$/);
    if (route !== '/today') await page.goto(base + route);
  } else {
    await page.goto(base + route);
  }
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  if (PROJECTED_DENSITY) await page.evaluate((d) => document.documentElement.setAttribute('data-density', d), PROJECTED_DENSITY);
}

async function setPanel(page: Page, want: 'open' | 'closed') {
  const openBtn = page.getByRole('button', { name: 'Open Sixth' });
  const closeBtn = page.getByRole('button', { name: 'Close Sixth' }).first();
  if (want === 'open' && (await openBtn.isVisible())) await openBtn.click();
  if (want === 'closed' && (await closeBtn.isVisible())) await closeBtn.click();
  await page.waitForTimeout(300);
  return want === 'open' ? !(await openBtn.isVisible()) : !(await closeBtn.isVisible());
}

async function navState(page: Page): Promise<string> {
  return page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll('nav')).map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
    const side = navs.filter((r) => r.top < window.innerHeight / 2 && r.height > window.innerHeight / 2);
    const bottom = navs.some((r) => r.top > window.innerHeight / 2);
    if (!side.length) return bottom ? 'bottom bar' : 'hidden (menu)';
    const width = side.reduce((w, r) => w + r.width, 0);
    return width > 100 ? `side ${Math.round(width)}px` : `rail ${Math.round(width)}px`;
  });
}

for (const app of Object.keys(APPS) as (keyof typeof APPS)[]) {
  for (const width of WIDTHS) {
    test.describe(`${app} @ ${width}`, () => {
      test.use({ viewport: { width, height: HEIGHT[width] } });
      for (const route of APPS[app].routes) {
        for (const panel of ['closed', 'open'] as const) {
          test(`${app} ${route} ${width}px panel ${panel}`, async ({ page }, info) => {
            await open(page, app, route);
            const reached = await setPanel(page, panel);
            const nav = await navState(page);
            const violations = await runAll(page);
            record(info, { app, route, width, panel: reached ? panel : `${panel} (unreachable)`, nav, violations });
            for (const check of ['overflow', 'clipped', 'control-height', 'focus-visible'] as const) {
              const v = violations.filter((x) => x.check === check);
              expect.soft(v, `${check} at ${width}px, panel ${panel}`).toEqual([]);
            }
          });
        }
      }
    });
  }
}

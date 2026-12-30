import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { HEIGHT, runAll } from './checks';

/**
 * SX-DS-01 §11 nav dimension for Personal, the app with a user nav toggle.
 * The route matrix runs with the nav as the shell leaves it (expanded, or
 * auto-collapsed below 1280 px with Sixth open). This pass covers the other
 * state at every width with a side nav: collapsed by the user, and expanded by
 * the user at 1024 px with Sixth open. Rows go to layout-report/personal-nav.jsonl.
 * Business has no nav toggle; its nav state follows width and panel, so its
 * route matrix already covers both states.
 */

const BASE = 'http://localhost:5182';
const REPORT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'layout-report', 'personal-nav.jsonl');
const ROUTES = ['/today', '/hubs/hub_household', '/hubs/hub_running', '/library', '/follows', '/import', '/people', '/plan', '/brand', '/settings', '/concepts'] as const;
const DESKTOP = [1024, 1440, 1920] as const;

async function openDemo(page: Page, route: string, collapsed: boolean) {
  await page.goto(`${BASE}/welcome`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/welcome`);
  await page.getByRole('button', { name: /Explore the demo household/ }).click();
  await expect(page).toHaveURL(/\/today$/);
  if (route !== '/today') await page.goto(BASE + route);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  if (collapsed) {
    await page.getByRole('button', { name: 'Collapse navigation' }).click();
    await page.waitForTimeout(400);
  }
}

async function setPanel(page: Page, want: 'open' | 'closed') {
  const openBtn = page.getByRole('button', { name: 'Open Sixth' });
  const closeBtn = page.getByRole('button', { name: 'Close Sixth' }).first();
  if (want === 'open' && (await openBtn.isVisible())) await openBtn.click();
  if (want === 'closed' && (await closeBtn.isVisible())) await closeBtn.click();
  await page.waitForTimeout(350);
  return want === 'open' ? !(await openBtn.isVisible()) : !(await closeBtn.isVisible());
}

const navState = (page: Page) => page.evaluate(() => document.querySelector('[data-nav]')?.getAttribute('data-nav') ?? 'no shell');

function record(row: Record<string, unknown>) {
  mkdirSync(dirname(REPORT), { recursive: true });
  appendFileSync(REPORT, JSON.stringify(row) + '\n');
}

function expectClean(violations: Awaited<ReturnType<typeof runAll>>, where: string) {
  for (const check of ['overflow', 'clipped', 'control-height', 'focus-visible'] as const) {
    expect.soft(violations.filter((x) => x.check === check), `${check} ${where}`).toEqual([]);
  }
}

for (const width of DESKTOP) {
  test.describe(`personal nav collapsed @ ${width}`, () => {
    test.use({ viewport: { width, height: HEIGHT[width] } });
    for (const route of ROUTES) {
      for (const panel of ['closed', 'open'] as const) {
        test(`${route} ${width}px nav collapsed, panel ${panel}`, async ({ page }) => {
          await openDemo(page, route, true);
          const reached = await setPanel(page, panel);
          await page.waitForTimeout(250);
          const nav = await navState(page);
          const violations = await runAll(page);
          record({ route, width, panel, navWanted: 'collapsed', nav, violations });
          expect(reached, `panel ${panel} reachable`).toBe(true);
          expect(nav).toBe('collapsed');
          expectClean(violations, `${route} at ${width}px, nav collapsed, panel ${panel}`);
        });
      }
    }
  });
}

test.describe('personal nav expanded by the user @ 1024 with Sixth open', () => {
  test.use({ viewport: { width: 1024, height: HEIGHT[1024] } });
  for (const route of ROUTES) {
    test(`${route} 1024px nav expanded, panel open`, async ({ page }) => {
      await openDemo(page, route, false);
      expect(await setPanel(page, 'open')).toBe(true);
      await page.getByRole('button', { name: 'Expand navigation' }).click();
      await page.waitForTimeout(500);
      const nav = await navState(page);
      const violations = await runAll(page);
      record({ route, width: 1024, panel: 'open', navWanted: 'expanded', nav, violations });
      expect(nav).toBe('expanded');
      expectClean(violations, `${route} at 1024px, nav expanded, panel open`);
    });
  }
});

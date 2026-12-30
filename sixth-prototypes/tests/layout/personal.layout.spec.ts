import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { HEIGHT, WIDTHS, runAll } from './checks';

/**
 * SX-DS-01 §11 layout matrix for every Personal route: 5 widths × Sixth panel
 * closed/open. Welcome and onboarding run before an account exists and have
 * no Sixth panel, so they are checked once per width. Results are appended to
 * layout-report/personal-routes.jsonl.
 */

const BASE = 'http://localhost:5182';
const REPORT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'layout-report', 'personal-routes.jsonl');

const PRE_ACCOUNT = ['/welcome', '/onboarding'] as const;
const ROUTES = ['/today', '/hubs/hub_household', '/hubs/hub_running', '/library', '/follows', '/import', '/people', '/plan', '/brand', '/settings', '/concepts', '/not-a-page'] as const;

async function openPre(page: Page, route: (typeof PRE_ACCOUNT)[number]) {
  await page.goto(`${BASE}/welcome`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/welcome`);
  if (route === '/onboarding') {
    await page.getByLabel('Your name').fill('Priya Shah');
    await page.getByLabel('Email').fill('priya@example.test');
    await page.getByRole('button', { name: 'Create account and start' }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
  }
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
}

async function openDemo(page: Page, route: string) {
  await page.goto(`${BASE}/welcome`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/welcome`);
  await page.getByRole('button', { name: /Explore the demo household/ }).click();
  await expect(page).toHaveURL(/\/today$/);
  if (route !== '/today') await page.goto(BASE + route);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
}

async function setPanel(page: Page, want: 'open' | 'closed') {
  const openBtn = page.getByRole('button', { name: 'Open Sixth' });
  const closeBtn = page.getByRole('button', { name: 'Close Sixth' }).first();
  if (want === 'open' && (await openBtn.isVisible())) await openBtn.click();
  if (want === 'closed' && (await closeBtn.isVisible())) await closeBtn.click();
  await page.waitForTimeout(350);
  return want === 'open' ? !(await openBtn.isVisible()) : !(await closeBtn.isVisible());
}

async function shellState(page: Page) {
  return page.evaluate(() => {
    const frame = document.querySelector('[data-nav]');
    const density = document.querySelector('[data-density]')?.getAttribute('data-density') ?? 'none';
    return { nav: frame?.getAttribute('data-nav') ?? 'no shell', density };
  });
}

function record(row: Record<string, unknown>) {
  mkdirSync(dirname(REPORT), { recursive: true });
  appendFileSync(REPORT, JSON.stringify(row) + '\n');
}

function expectClean(violations: Awaited<ReturnType<typeof runAll>>, where: string) {
  for (const check of ['overflow', 'clipped', 'control-height', 'focus-visible'] as const) {
    expect.soft(violations.filter((x) => x.check === check), `${check} ${where}`).toEqual([]);
  }
}

for (const width of WIDTHS) {
  test.describe(`personal routes @ ${width}`, () => {
    test.use({ viewport: { width, height: HEIGHT[width] } });
    for (const route of PRE_ACCOUNT) {
      test(`${route} ${width}px (no Sixth panel before an account)`, async ({ page }) => {
        await openPre(page, route);
        const state = await shellState(page);
        const violations = await runAll(page);
        record({ route, width, panel: 'none (pre-account)', ...state, violations });
        expectClean(violations, `${route} at ${width}px`);
      });
    }
    for (const route of ROUTES) {
      for (const panel of ['closed', 'open'] as const) {
        test(`${route} ${width}px panel ${panel}`, async ({ page }) => {
          await openDemo(page, route);
          const reached = await setPanel(page, panel);
          const state = await shellState(page);
          const violations = await runAll(page);
          record({ route, width, panel: reached ? panel : `${panel} (unreachable)`, ...state, violations });
          expect(reached, `panel ${panel} reachable`).toBe(true);
          expectClean(violations, `${route} at ${width}px, panel ${panel}`);
        });
      }
    }
  });
}

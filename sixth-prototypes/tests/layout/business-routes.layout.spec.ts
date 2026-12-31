import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { HEIGHT, WIDTHS, runAll } from './checks';

/**
 * SX-DS-01 §11 matrix for every Business route (the shared matrix samples
 * five): 5 widths × Sixth panel closed/open, plus the heavy and long-label
 * samples (panel closed) on the routes that show records. Rows go to their own report so
 * the shared results.jsonl keeps its sample. Summarise with
 * `node scripts/layout-report.mjs layout-report/business-routes.jsonl`.
 */

const BASE = 'http://localhost:5181';
const ROUTES = [
  '/today',
  '/customers',
  '/customers/cus_jordan',
  '/inquiries',
  '/inquiries/inq_jrivera',
  '/tasks',
  '/schedule',
  '/activity',
  '/reports',
  '/growth/campaigns',
  '/services',
  '/admin/workspace',
  '/admin/configuration',
  '/admin/roles',
  '/admin/branding',
  '/admin/data',
];
const VARIANTS = {
  heavy: { button: 'Add a heavy sample', routes: ['/today', '/customers', '/inquiries', '/tasks', '/schedule', '/activity', '/reports'] },
  long: { button: 'Add a long-label sample', routes: ['/today', '/customers', '/customers/cus_long', '/inquiries', '/inquiries/inq_long', '/tasks', '/activity'] },
} as const;
const REPORT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'layout-report', 'business-routes.jsonl');

async function setPanel(page: Page, want: 'open' | 'closed') {
  const openBtn = page.getByRole('button', { name: 'Open Sixth' });
  const closeBtn = page.getByRole('button', { name: 'Close Sixth' }).first();
  if (want === 'open' && (await openBtn.isVisible())) await openBtn.click();
  if (want === 'closed' && (await closeBtn.isVisible())) await closeBtn.click();
  await page.waitForTimeout(300);
  return want === 'open' ? !(await openBtn.isVisible()) : !(await closeBtn.isVisible());
}

async function shellState(page: Page) {
  return page.evaluate(() => ({
    nav: document.querySelector('[data-nav]')?.getAttribute('data-nav') ?? '',
    density: document.querySelector('main [data-density]')?.getAttribute('data-density') ?? '',
  }));
}

for (const width of WIDTHS) {
  test.describe(`business routes @ ${width}`, () => {
    test.use({ viewport: { width, height: HEIGHT[width] } });
    for (const route of ROUTES) {
      for (const panel of ['closed', 'open'] as const) {
        test(`business ${route} ${width}px panel ${panel}`, async ({ page }, info) => {
          await page.goto(BASE + route);
          await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
          const reached = await setPanel(page, panel);
          const { nav, density } = await shellState(page);
          const violations = await runAll(page);
          mkdirSync(dirname(REPORT), { recursive: true });
          appendFileSync(
            REPORT,
            JSON.stringify({ app: 'business', route, width, panel: reached ? panel : `${panel} (unreachable)`, nav, density, violations, test: info.title }) + '\n',
          );
          for (const check of ['overflow', 'clipped', 'control-height', 'focus-visible'] as const) {
            expect.soft(violations.filter((v) => v.check === check), `${check} at ${width}px, panel ${panel}`).toEqual([]);
          }
        });
      }
    }
    for (const [variant, { button, routes }] of Object.entries(VARIANTS)) {
      for (const route of routes) {
        test(`business ${variant} ${route} ${width}px panel closed`, async ({ page }, info) => {
          await page.goto(BASE + '/admin/data');
          await page.getByRole('button', { name: button }).click();
          await page.goto(BASE + route);
          await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
          const reached = await setPanel(page, 'closed');
          const { nav, density } = await shellState(page);
          const violations = await runAll(page);
          const mainHeight = await page.evaluate(() => document.getElementById('main')?.scrollHeight ?? 0);
          mkdirSync(dirname(REPORT), { recursive: true });
          appendFileSync(
            REPORT,
            JSON.stringify({ app: 'business', variant, route, width, panel: reached ? 'closed' : 'closed (unreachable)', nav, density, mainHeight, violations, test: info.title }) + '\n',
          );
          for (const check of ['overflow', 'clipped', 'control-height', 'focus-visible'] as const) {
            expect.soft(violations.filter((v) => v.check === check), `${check} at ${width}px, ${variant} data`).toEqual([]);
          }
        });
      }
    }
  });
}

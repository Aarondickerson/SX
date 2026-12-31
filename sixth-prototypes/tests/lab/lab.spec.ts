import { expect, test } from '@playwright/test';
import { runAll } from '../layout/checks';

/** Design Lab: alignment rules, governance, layout checks and visual regression snapshots. */

const PAGES = [
  { path: '/', name: 'foundations', height: 2300 },
  { path: '/components', name: 'components', height: 3900 },
  { path: '/density', name: 'density', height: 900 },
  { path: '/themes', name: 'themes', height: 1700 },
  { path: '/shells', name: 'shells', height: 2800 },
  { path: '/hubs', name: 'hubs', height: 3350 },
] as const;

test.describe('visual regression @ 1440', () => {
  for (const p of PAGES) {
    test(`${p.name} matches its snapshot`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: p.height });
      await page.goto(p.path);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveScreenshot(`${p.name}-1440.png`, { animations: 'disabled', maxDiffPixelRatio: 0.01 });
    });
  }
  test('foundations matches its snapshot at 390', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 3600 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page).toHaveScreenshot('foundations-390.png', { animations: 'disabled', maxDiffPixelRatio: 0.01 });
  });
});

test.describe('layout checks', () => {
  for (const width of [390, 1440]) {
    for (const p of PAGES) {
      test(`${p.name} has no overflow, clipping, small targets or invisible focus at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(p.path);
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
        expect(await runAll(page)).toEqual([]);
      });
    }
  }
});

test.describe('founder layout rules', () => {
  test('nav icons share one vertical axis and labels share one left anchor, expanded and collapsed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const axis = () =>
      page.evaluate(() => {
        const nav = document.querySelector('nav[data-nav-state]')!.getBoundingClientRect();
        const icons = Array.from(document.querySelectorAll('[data-nav-icon]')).map((e) => {
          const r = e.getBoundingClientRect();
          return Math.round(r.left + r.width / 2 - nav.left);
        });
        const labels = Array.from(document.querySelectorAll('[data-nav-label]')).map((e) => Math.round(e.getBoundingClientRect().left - nav.left));
        return { icons: [...new Set(icons)], labels: [...new Set(labels)] };
      });
    const expanded = await axis();
    expect(expanded.icons).toEqual([32]);
    expect(expanded.labels).toHaveLength(1);
    await page.getByRole('button', { name: 'Collapse navigation' }).click();
    await page.waitForTimeout(500);
    const collapsed = await axis();
    expect(collapsed.icons).toEqual([32]);
    expect(collapsed.labels).toEqual([]);
  });

  test('page header, tab row and content share one left edge, 40 px above content', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/components');
    const m = await page.evaluate(() => {
      const left = (s: string) => Math.round(document.querySelector(s)!.getBoundingClientRect().left);
      const header = document.querySelector('[data-anchor="page-header"]')!.getBoundingClientRect();
      const next = document.querySelector('[data-anchor="page-header"]')!.nextElementSibling!.getBoundingClientRect();
      return { h1: left('h1'), tabs: left('[role="tablist"]'), section: left('[data-anchor="section"]'), gap: Math.round(next.top - header.bottom) };
    });
    expect(m.tabs).toBe(m.h1);
    expect(m.section).toBe(m.h1);
    expect(m.gap).toBe(40);
  });

  test('every card uses one container style and one title style', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/components');
    const styles = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[data-tone="default"]'));
      return {
        shadows: [...new Set(cards.map((c) => getComputedStyle(c).boxShadow))],
        borders: [...new Set(cards.map((c) => getComputedStyle(c).borderTopWidth))],
        radii: [...new Set(cards.map((c) => getComputedStyle(c).borderTopLeftRadius))],
        titles: [...new Set(cards.map((c) => c.querySelector('h3')).filter(Boolean).map((h) => `${getComputedStyle(h!).fontSize}/${getComputedStyle(h!).fontWeight}`))],
      };
    });
    expect(styles).toEqual({ shadows: ['none'], borders: ['1px'], radii: ['14px'], titles: ['15px/600'] });
  });

  test('comfortable density carries the 8 / 16 / 24 / 32 / 40 roles', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/density');
    const v = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="density-comfortable"] [data-density]')!;
      const cs = getComputedStyle(el);
      const g = (n: string) => cs.getPropertyValue(n).trim();
      const h = (s: string) => Math.round(el.querySelector(s)!.getBoundingClientRect().height);
      return { micro: g('--gap-micro'), component: g('--gap-component'), card: g('--card-pad'), section: g('--gap-section'), structural: g('--gap-structural'), input: h('input') };
    });
    expect(v).toEqual({ micro: '8px', component: '16px', card: '24px', section: '32px', structural: '40px', input: 40 });
  });
});

test.describe('governance', () => {
  test('renders a Sixth-composed Hub from registered components and flags the rejected one', async ({ page }) => {
    await page.goto('/hubs');
    const accepted = page.getByTestId('hub-accepted');
    await expect(accepted.getByRole('heading', { level: 2, name: 'Operations this week' })).toBeVisible();
    await expect(accepted.locator('[data-density="compact"]')).toBeVisible();
    const rejected = page.getByTestId('hub-rejected').getByRole('alert', { name: 'Composition rejected' });
    await expect(rejected).toContainText('hero-banner');
    for (const cat of ['Navigation', 'Accessibility', 'Responsive behaviour', 'Interaction pattern', 'Raw styling']) await expect(rejected).toContainText(cat);
    await page.getByRole('radio', { name: 'Personal' }).click();
    await expect(accepted.getByRole('heading', { level: 2, name: 'Household week' })).toBeVisible();
  });

  test('the custom-composition input runs governance and renders only what passes', async ({ page }) => {
    await page.goto('/hubs');
    const out = page.getByTestId('hub-custom');
    await expect(out.getByRole('heading', { level: 2, name: 'Jobs this week' })).toBeVisible();
    const bad = { version: 1, id: 'x', title: '   ', sections: [{ id: 's', title: 'Pipeline', blocks: [{ id: 'b', component: 'board', span: { sm: 1, md: 1 }, props: { title: 'Jobs', dataset: 'jobs-by-stage' } }] }] };
    await page.getByLabel('Composition JSON', { exact: true }).fill(JSON.stringify(bad));
    await page.getByRole('button', { name: 'Check with governance' }).click();
    const alert = out.getByRole('alert', { name: 'Composition rejected' });
    await expect(alert).toContainText('$.title');
    await expect(alert).toContainText('$.sections[0].blocks[0].span.sm');
    await expect(alert).toContainText('$.sections[0].blocks[0].span.md');
    await expect(out.locator('[data-hub]')).toHaveCount(0);
    await page.getByLabel('Composition JSON', { exact: true }).fill('{ not json');
    await page.getByRole('button', { name: 'Check with governance' }).click();
    await expect(out.getByRole('alert')).toContainText('Not valid JSON');
  });

  test('the components page runs MonthGrid, Drawer and a live IntelligenceConsole', async ({ page }) => {
    await page.goto('/components');
    await expect(page.getByRole('grid').first()).toBeVisible();
    await page.getByRole('button', { name: 'Open drawer' }).click();
    const drawer = page.getByRole('dialog', { name: 'Visit details' });
    await expect(drawer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(page.getByRole('button', { name: 'Open drawer' })).toBeFocused();
    await page.getByLabel('What should Sixth prepare?').fill('Note: call Oak Lane back');
    await page.getByRole('button', { name: 'Prepare' }).click();
    await expect(page.getByText('Adds the note “call Oak Lane back”.')).toBeVisible();
  });

  test('blocks a personalization theme that fails contrast', async ({ page }) => {
    await page.goto('/themes');
    await expect(page.getByRole('region', { name: /Sunflower/ }).or(page.locator('section', { hasText: 'Sunflower' })).first()).toContainText('Blocked: fails AA');
  });
});

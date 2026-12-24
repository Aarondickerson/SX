import { test, expect, type Page } from '@playwright/test';

/**
 * SIXTH-620 / D05 V12: with `prefers-reduced-motion: reduce`, overlays appear
 * instantly (no slide or fade) and the shimmer is static.
 */

test.use({ reducedMotion: 'reduce' });

async function mockLogin(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Verification code').fill('123456');
  await page.getByRole('button', { name: /Verify/ }).click();
  await page.waitForURL(/\/select-location|\/home/);
  if (/\/select-location/.test(page.url())) {
    await page.getByRole('heading', { name: 'Choose a location' }).waitFor();
    await page.getByRole('button').first().click();
    await page.waitForURL(/\/home/);
  }
}

test('record drawer opens without a slide or fade', async ({ page }) => {
  await mockLogin(page);
  await page.goto('/patients');
  await page.locator('tbody tr').first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const motion = await dialog.evaluate((d) => {
    const panel = getComputedStyle(d.parentElement!);
    const scrim = getComputedStyle(d.parentElement!.parentElement!);
    return { panel: panel.animationName, transform: panel.transform, scrim: scrim.animationName };
  });
  expect(motion).toEqual({ panel: 'none', transform: 'none', scrim: 'none' });
});

test('skeleton shimmer is static', async ({ page }) => {
  await page.goto('/login');
  const name = await page.evaluate(() => {
    const el = document.createElement('div');
    el.className = 'skeleton';
    document.body.append(el);
    return getComputedStyle(el, '::after').animationName;
  });
  expect(name).toBe('none');
});

import { test, expect } from '@playwright/test';

/**
 * Migration guard: the app boots and the shell renders. Kept intentionally
 * light; expanded as inquiry-intake-transaction adds real flows.
 */
test('app boots and renders the shell', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#root')).not.toBeEmpty();
});

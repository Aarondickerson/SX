import { test, expect, type Page } from '@playwright/test';

/**
 * SIXTH-643 / D04-3: the customer record shows the header contact grid and
 * keyboard-operable section tabs. Local demo data only.
 */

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

test('record header shows the contact grid and tabs move with the arrow keys', async ({ page }) => {
  await mockLogin(page);
  await page.goto('/patients/c_jamie');

  const summary = page.getByRole('region', { name: 'Record summary' });
  await expect(summary.getByRole('heading', { name: 'Jamie Lee' })).toBeVisible();
  await expect(summary.getByText('Location')).toBeVisible();

  const overview = page.getByRole('tab', { name: 'Overview' });
  await expect(overview).toHaveAttribute('aria-selected', 'true');
  await overview.focus();
  await page.keyboard.press('ArrowRight');
  const visits = page.getByRole('tab', { name: 'Visits' });
  await expect(visits).toHaveAttribute('aria-selected', 'true');
  await expect(visits).toBeFocused();
  await expect(page.getByRole('tabpanel').getByText('Appointments')).toBeVisible();
});

test('unknown record id shows not found', async ({ page }) => {
  await mockLogin(page);
  await page.goto('/patients/does-not-exist');
  await expect(page.getByText('Record not found')).toBeVisible();
});

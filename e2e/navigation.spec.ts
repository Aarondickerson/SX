import { test, expect, type Page } from '@playwright/test';

/**
 * Navigation v1.1 (SX-DESIGN-NAV-001) + pipeline reconciliation (§9.2):
 * mock-path checks that run in the default localStorage backend (no creds).
 * They guard the route migration (preserve bookmarks) and the board-as-view.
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

test.describe('route migration preserves bookmarks', () => {
  test('/pipeline redirects to the Patients board view', async ({ page }) => {
    await mockLogin(page);
    await page.goto('/pipeline');
    await expect(page).toHaveURL(/\/patients\?view=board/);
    // The board view is active inside the Patients directory, with the
    // reconciled stage filter present.
    await expect(page.getByRole('radio', { name: 'Board' })).toBeChecked();
    await expect(page.getByLabel('Filter by pipeline stage')).toBeVisible();
  });

  test('/patients/pipeline redirects to the board view too', async ({ page }) => {
    await mockLogin(page);
    await page.goto('/patients/pipeline');
    await expect(page).toHaveURL(/\/patients\?view=board/);
  });

  test('/inbox redirects to the canonical /tasks route', async ({ page }) => {
    await mockLogin(page);
    await page.goto('/inbox');
    await expect(page).toHaveURL(/\/tasks$/);
    await expect(page.getByRole('heading', { name: 'Tasks & activity' })).toBeVisible();
  });
});

test.describe('two-level grouped navigation shell', () => {
  test('shows the primary domains, admin and the Sixth launcher', async ({ page }) => {
    await mockLogin(page);
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByText('Work')).toBeVisible();
    await expect(nav.getByText('Operations')).toBeVisible();
    await expect(nav.getByText('Services')).toBeVisible();
    await expect(page.getByText('Admin', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /ask sixth/i }).first()).toBeVisible();
    // Tasks & activity is reachable at its canonical route from the nav.
    await page.getByRole('link', { name: 'Tasks & activity' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
  });
});

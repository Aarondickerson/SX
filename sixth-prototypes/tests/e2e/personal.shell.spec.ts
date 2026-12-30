import { expect, test } from '@playwright/test';

test.describe('Personal skeleton', () => {
  test('loads its own shell: written sidebar with Hubs, no Business rail, Sixth closed', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/today$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Maya');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
    for (const hub of ['Running', 'Household', 'Journal', 'Money']) await expect(nav.getByRole('link', { name: new RegExp(`^${hub}`) })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Operations' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open Sixth' })).toBeVisible();
  });

  test('theme persists separately from Business', async ({ page }) => {
    await page.goto('/today');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => localStorage.getItem('sixth.px.personal.theme'))).toBe('dark');
  });

  test('Create with Sixth opens the panel with a proposal; applying adds the reminder', async ({ page }) => {
    await page.goto('/today');
    await page.getByLabel('Create with Sixth').fill('Remind me to stretch tonight');
    await page.getByRole('button', { name: 'Prepare' }).first().click();
    const dock = page.getByRole('complementary', { name: 'Sixth' });
    await expect(dock).toContainText('Adds the reminder "stretch"');
    await dock.getByRole('button', { name: /^(Apply|Confirm and apply)$/ }).click();
    await expect(dock).toContainText('Reminder set');
    await page.reload();
    await expect(page.getByText('stretch', { exact: true })).toBeVisible();
  });

  test('a Hub switches Views and remembers the choice', async ({ page }) => {
    await page.goto('/hubs/hub_household');
    await page.getByRole('radio', { name: 'Board' }).click();
    await expect(page.getByRole('note')).toContainText('PX-01D');
    await page.reload();
    await expect(page.getByRole('radio', { name: 'Board' })).toBeChecked();
  });

  test('reset restores the Personal seed only', async ({ page }) => {
    await page.goto('/today');
    await page.getByRole('checkbox', { name: /Mark "Pack Leo’s field-trip lunch" done/ }).check();
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Reset to seed data' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Reset data' }).click();
    await page.goto('/today');
    await expect(page.getByRole('checkbox', { name: /Mark "Pack Leo’s field-trip lunch" done/ })).not.toBeChecked();
  });

  test('mobile: bottom navigation and Sixth as a sheet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/today');
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Library' })).toBeVisible();
    await page.getByRole('button', { name: 'Open Sixth' }).click();
    await expect(page.getByRole('dialog', { name: 'Sixth' })).toBeVisible();
  });
});

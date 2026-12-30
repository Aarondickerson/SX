import { expect, test } from '@playwright/test';

test.describe('Business skeleton', () => {
  test('loads the shell with rail, written navigation and Today', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/today$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Maria');
    const rail = page.getByRole('navigation', { name: 'Primary' });
    await expect(rail.getByRole('link', { name: 'Work' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('navigation', { name: 'Work sections' }).getByRole('link', { name: 'Patients' })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Sixth' })).toBeVisible();
  });

  test('rail tooltip appears on keyboard focus', async ({ page }) => {
    await page.goto('/today');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Analytics' }).focus();
    await expect(page.getByRole('tooltip')).toHaveText('Analytics');
  });

  test('theme toggle switches tokens and persists across reload', async ({ page }) => {
    await page.goto('/today');
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(await bg()).toBe('rgb(246, 246, 242)');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await bg()).toBe('rgb(18, 18, 20)');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('completing a task persists, and reset restores the seed', async ({ page }) => {
    await page.goto('/today');
    const box = page.getByRole('checkbox', { name: /Mark "Priya Shah — insurance follow-up" done/ });
    await box.check();
    await page.reload();
    await expect(page.getByRole('checkbox', { name: /Priya Shah — insurance follow-up/ })).toBeChecked();

    await page.goto('/admin/data');
    await page.getByRole('button', { name: 'Reset to seed data' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('Personal prototype data is not affected');
    await dialog.getByRole('button', { name: 'Reset data' }).click();
    await page.goto('/today');
    await expect(page.getByRole('checkbox', { name: /Mark "Priya Shah — insurance follow-up" done/ })).not.toBeChecked();
  });

  test('role gating hides Admin for front office', async ({ page }) => {
    await page.goto('/today');
    await page.getByLabel('Viewing as role').selectOption('front_office');
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Admin' })).toHaveCount(0);
    await page.goto('/admin/roles');
    await expect(page.getByRole('note')).toContainText('Front office');
  });

  test('Sixth proposes, then applies only after the user confirms', async ({ page }) => {
    await page.goto('/today');
    const dock = page.getByRole('complementary', { name: 'Sixth' });
    await dock.getByLabel('What should Sixth prepare?').fill('Follow up with Dana tomorrow');
    await dock.getByRole('button', { name: 'Prepare' }).click();
    await expect(dock).toContainText('Follow up with Dana Lowe');
    await dock.getByRole('button', { name: /^(Apply|Confirm and apply)$/ }).click();
    await expect(dock).toContainText('Follow-up added');
  });
});

import { expect, test } from '@playwright/test';

test.describe('Business shell', () => {
  test('primary navigation reaches every page with an active indicator', async ({ page }) => {
    await page.goto('/today');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    const visits: [string, string][] = [
      ['Work', 'Inquiries'],
      ['Work', 'Tasks & follow-ups'],
      ['Operations', 'Schedule'],
      ['Operations', 'History & activity'],
      ['Analytics', 'Basic reports'],
      ['Services', 'Service requests'],
      ['Admin', 'Roles & access'],
    ];
    for (const [group, leaf] of visits) {
      const link = nav.getByRole('list', { name: group }).getByRole('link', { name: leaf });
      await link.click();
      await expect(link).toHaveAttribute('aria-current', 'page');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(leaf);
    }
  });

  test('global search finds people and inquiries', async ({ page }) => {
    await page.goto('/today');
    await page.getByRole('combobox', { name: /Search/ }).fill('rivera');
    await page.getByRole('option', { name: /Jordan Rivera/ }).first().click();
    await expect(page).toHaveURL(/\/customers\/cus_jordan$/);
  });

  test('loads the shell with rail, written navigation and Today', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/today$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Maria');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Patients' })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Sixth' })).toBeVisible();
  });

  test('the user can collapse the nav to icons, and it stays collapsed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/today');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await nav.getByRole('button', { name: 'Collapse navigation' }).click();
    await expect(page.locator('[data-nav]')).toHaveAttribute('data-nav', 'collapsed');
    await expect(nav.getByRole('link', { name: 'Inquiries' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Work pages' }).getByRole('link', { name: 'Inquiries' })).toBeVisible();
    await page.reload();
    await expect(page.locator('[data-nav]')).toHaveAttribute('data-nav', 'collapsed');
    await nav.getByRole('button', { name: 'Expand navigation' }).click();
    await expect(page.locator('[data-nav]')).toHaveAttribute('data-nav', 'expanded');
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
    const box = page.getByRole('checkbox', { name: /Mark "Priya Shah — Insurance follow-up" done/ });
    await box.click();
    await expect(page.getByRole('checkbox', { name: /Mark "Priya Shah — Insurance follow-up" not done/ })).toBeChecked();
    await page.reload();
    await expect(page.getByRole('checkbox', { name: /Priya Shah — Insurance follow-up/ })).toBeChecked();

    await page.goto('/admin/data');
    await page.getByRole('button', { name: 'Reset to seed data' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('Personal prototype data is not affected');
    await dialog.getByRole('button', { name: 'Reset data' }).click();
    await page.goto('/today');
    await expect(page.getByRole('checkbox', { name: /Mark "Priya Shah — Insurance follow-up" done/ })).not.toBeChecked();
  });

  test('role gating hides Admin and Analytics for front office; clinicians cannot request visits', async ({ page }) => {
    await page.goto('/today');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('list', { name: 'Admin' })).toBeVisible();
    await page.getByLabel('Viewing as role').selectOption('front_office');
    await expect(nav.getByRole('list', { name: 'Admin' })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Branding' })).toHaveCount(0);
    await page.goto('/admin/roles');
    await expect(page.getByRole('note')).toContainText('Front office');
    await expect(nav.getByRole('link', { name: 'Basic reports' })).toHaveCount(0);
    await page.getByLabel('Viewing as role').selectOption('clinician');
    await page.goto('/customers/cus_jordan?tab=visits');
    await expect(page.getByRole('button', { name: 'Request appointment' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);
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

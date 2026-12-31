import { expect, test, type Page } from '@playwright/test';
import { asRole, askSixth, dock, navTo } from './business.helpers';

const markBg = (page: Page) => page.getByRole('img', { name: 'Woodlands Family Dental' }).first().evaluate((el) => getComputedStyle(el).backgroundColor);
const sixthColour = (page: Page) => dock(page).getByText('Sixth', { exact: true }).first().evaluate((el) => getComputedStyle(el).color);
const rail = (page: Page) => page.getByRole('navigation', { name: 'Primary' });

test.describe('Configuration: preview before commit', () => {
  test('branding and module changes preview across the app, then apply on commit', async ({ page }) => {
    await page.goto('/admin/branding');
    expect(await markBg(page)).toBe('rgb(29, 78, 216)');
    await page.getByRole('radio', { name: 'Lagoon teal' }).click();
    await expect(page.getByRole('heading', { name: '1 pending change' })).toBeVisible();
    // Drafting alone changes nothing.
    expect(await markBg(page)).toBe('rgb(29, 78, 216)');

    await navTo(page, 'Configuration');
    await page.getByRole('switch', { name: 'Basic reports' }).click();
    const pending = page.getByRole('list', { name: 'Pending changes' });
    await expect(pending).toContainText('Accent colour: Sixth blue (default) → Lagoon teal');
    await expect(pending).toContainText('Basic reports module: on → off');
    await expect(rail(page).getByRole('link', { name: 'Basic reports' })).toBeVisible();

    await page.getByRole('button', { name: 'Preview' }).click();
    await expect(page.getByRole('region', { name: 'Configuration preview' })).toContainText('Nothing is saved until you commit');
    await expect(rail(page).getByRole('link', { name: 'Basic reports' })).toHaveCount(0);
    expect(await markBg(page)).toBe('rgb(15, 118, 110)');

    await page.getByRole('button', { name: 'Exit preview' }).first().click();
    await expect(rail(page).getByRole('link', { name: 'Basic reports' })).toBeVisible();
    expect(await markBg(page)).toBe('rgb(29, 78, 216)');

    await page.getByRole('button', { name: 'Commit', exact: true }).click();
    const confirm = page.getByRole('alertdialog', { name: 'Commit these changes?' });
    await confirm.getByRole('button', { name: 'Commit changes' }).click();
    await expect(page.getByRole('heading', { name: 'No pending changes' })).toBeVisible();
    await expect(page.getByText('Version 2')).toBeVisible();
    await expect(rail(page).getByRole('link', { name: 'Basic reports' })).toHaveCount(0);
    expect(await markBg(page)).toBe('rgb(15, 118, 110)');
    expect(await sixthColour(page)).toBe('rgb(29, 78, 216)');

    await page.reload();
    await expect(rail(page).getByRole('link', { name: 'Basic reports' })).toHaveCount(0);
    await page.goto('/reports');
    await expect(page.getByRole('note')).toContainText('turned off for this workspace');

    await page.goto('/admin/configuration');
    await page.getByRole('button', { name: 'Restore' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Restore version' }).click();
    await expect(page.getByText('Version 3')).toBeVisible();
    await expect(rail(page).getByRole('link', { name: 'Basic reports' })).toBeVisible();
    expect(await markBg(page)).toBe('rgb(29, 78, 216)');
  });

  test('discarding a draft leaves the committed configuration alone', async ({ page }) => {
    await page.goto('/admin/configuration');
    await page.getByRole('radio', { name: 'General: Customers' }).click();
    await page.getByRole('button', { name: 'Preview' }).click();
    await page.goto('/customers');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Customers');
    await page.goto('/admin/configuration');
    await page.getByRole('button', { name: 'Discard' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Discard changes' }).click();
    await expect(page.getByRole('region', { name: 'Configuration preview' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'No pending changes' })).toBeVisible();
  });

  test('a custom accent that fails contrast cannot be chosen', async ({ page }) => {
    await page.goto('/admin/branding');
    await page.getByLabel('Custom colour (hex)').fill('#FFE066');
    await expect(page.getByRole('radio', { name: 'Custom colour' })).toBeDisabled();
    await page.getByLabel('Custom colour (hex)').fill('#0E7490');
    await page.getByRole('radio', { name: 'Custom colour' }).click();
    await expect(page.getByRole('list', { name: 'Pending changes' })).toContainText('custom #0E7490');
  });

  test('turning off a Sixth capability is enforced; turning Sixth off removes the panel', async ({ page }) => {
    await page.goto('/admin/configuration');
    await page.getByRole('switch', { name: 'Create follow-up' }).click();
    await page.getByRole('button', { name: 'Commit', exact: true }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Commit changes' }).click();
    await askSixth(page, 'Follow up with Dana tomorrow');
    await expect(dock(page).getByRole('alert')).toContainText('Turned off for this workspace');

    await page.getByRole('switch', { name: 'Sixth assistance' }).click();
    await page.getByRole('button', { name: 'Commit', exact: true }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Commit changes' }).click();
    await expect(dock(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open Sixth' })).toHaveCount(0);
    await page.goto('/today');
    await expect(page.getByRole('heading', { name: 'Summary' })).toBeAttached();
  });

  test('roles without configuration access cannot reach it', async ({ page }) => {
    await page.goto('/today');
    await asRole(page, 'front_office');
    await page.goto('/admin/configuration');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not available for Front office');
  });
});

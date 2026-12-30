import { expect, test } from '@playwright/test';
import { demo } from './personal.helpers';

const accentOf = (page: import('@playwright/test').Page, sel: string) => page.locator(sel).evaluate((el) => getComputedStyle(el).getPropertyValue('--accent').trim());

test.describe('Brand kits', () => {
  test('live preview, a11y safeguard, save, persistence, and reset', async ({ page }) => {
    await demo(page, '/brand');
    const appBefore = await accentOf(page, 'body');
    await page.getByRole('radio', { name: /Clay/ }).click();
    await expect.poll(() => accentOf(page, '#kit-preview')).toBe('162 70 42');
    expect(await accentOf(page, 'body')).toBe(appBefore);
    await expect(page.getByText('Unsaved changes')).toBeVisible();

    await page.getByRole('textbox', { name: 'Primary', exact: true }).fill('#F5C2B0');
    await expect(page.getByText('Needs a fix before saving')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save brand kit' })).toBeDisabled();
    await page.getByRole('button', { name: 'Fix automatically' }).click();
    await expect(page.getByText('Readable in light and dark')).toBeVisible();

    await page.getByRole('radio', { name: /Clay/ }).click();
    await page.getByRole('radio', { name: 'Warm' }).click();
    await expect(page.getByTestId('tone-sample')).toContainText('Good news');
    await page.getByRole('button', { name: 'Save brand kit' }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await expect.poll(() => accentOf(page, 'body')).toBe('162 70 42');
    await page.reload();
    await expect.poll(() => accentOf(page, 'body')).toBe('162 70 42');

    const status = await page.locator('body').evaluate((el) => getComputedStyle(el).getPropertyValue('--bad').trim());
    await page.getByRole('button', { name: 'Reset to Sixth default' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => accentOf(page, 'body')).toBe(appBefore);
    expect(await page.locator('body').evaluate((el) => getComputedStyle(el).getPropertyValue('--bad').trim())).toBe(status);
  });

  test('a saved kit applies in dark mode with derived readable colours', async ({ page }) => {
    await demo(page, '/brand');
    await page.getByRole('radio', { name: /Sage/ }).click();
    await page.getByRole('button', { name: 'Save brand kit' }).click();
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    const dark = await accentOf(page, 'body');
    expect(dark).not.toBe('47 107 79');
    expect(dark).not.toBe('');
  });
});

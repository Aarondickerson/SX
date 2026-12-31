import { expect, test } from '@playwright/test';

const noHorizontalScroll = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth;

test.describe('Business layouts', () => {
  test('desktop: written navigation and Sixth panel', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/today');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'Inquiries' })).toBeVisible();
    await expect(nav.getByRole('list', { name: 'Admin' }).getByRole('link', { name: 'Branding' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Work pages' })).toHaveCount(0);
    await expect(page.getByRole('complementary', { name: 'Sixth' })).toBeVisible();
    expect(await page.evaluate(noHorizontalScroll)).toBe(true);
  });

  test('tablet: icon nav plus written page links; menu opens the full navigation', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1100 });
    await page.goto('/today');
    await expect(page.locator('[data-nav]')).toHaveAttribute('data-nav', 'collapsed');
    await expect(page.getByRole('navigation', { name: 'Work pages' }).getByRole('link', { name: 'Inquiries' })).toBeVisible();
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await expect(page.getByRole('dialog', { name: 'Woodlands Family Dental' })).toContainText('Inquiries');
    expect(await page.evaluate(noHorizontalScroll)).toBe(true);
  });

  test('mobile: bottom navigation, Today content and Sixth as a sheet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/today');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Maria');
    const bottom = page.getByRole('navigation', { name: 'Primary' });
    await expect(bottom).toBeVisible();
    await expect(bottom.getByRole('link', { name: 'Work' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('list', { name: 'Work queue' })).toBeVisible();
    expect(await page.evaluate(noHorizontalScroll)).toBe(true);

    await page.getByRole('navigation', { name: 'Work pages' }).getByRole('link', { name: 'Tasks' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.goBack();

    await page.getByRole('button', { name: 'Open Sixth' }).click();
    await expect(page.getByRole('dialog', { name: 'Sixth' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Sixth' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open Sixth' })).toBeFocused();

    await page.goto('/inquiries/inq_jrivera');
    expect(await page.evaluate(noHorizontalScroll)).toBe(true);
  });

  test('keyboard: record tabs follow arrow keys and dialogs close with Escape, returning focus', async ({ page }) => {
    await page.goto('/customers/cus_jordan');
    await page.getByRole('tab', { name: 'Overview' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Follow-ups/ })).toBeFocused();
    await expect(page.getByRole('tab', { name: /Follow-ups/ })).toHaveAttribute('aria-selected', 'true');

    const edit = page.getByRole('button', { name: 'Edit', exact: true });
    await edit.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Edit Jordan Rivera' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(edit).toBeFocused();
  });

  test('reduced motion turns off animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/today');
    await page.getByRole('button', { name: 'See all' }).click();
    const drawer = page.getByRole('dialog', { name: 'Team tasks' });
    await expect(drawer).toBeVisible();
    const anim = await drawer.evaluate((el) => getComputedStyle(el).animationName);
    expect(anim).toBe('none');
    await expect(drawer.getByRole('radio', { name: /Overdue/ })).toBeVisible();
  });
});

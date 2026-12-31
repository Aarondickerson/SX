import { expect, test, type Page } from '@playwright/test';

const addSample = async (page: Page, name: 'Add a heavy sample' | 'Add a long-label sample') => {
  await page.goto('/admin/data');
  await page.getByRole('button', { name }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Added a' }).first()).toBeAttached();
};

test.describe('SX-DS-01 review fixes', () => {
  test('a custom accent that fails only in dark mode is rejected with the reason', async ({ page }) => {
    await page.goto('/admin/branding');
    const input = page.getByLabel('Custom colour (hex)');
    await input.fill('#000088');
    const checks = page.locator('#accent-checks');
    await expect(checks).toContainText('Light mode: passes');
    await expect(checks).toContainText('Dark mode: fails');
    await expect(checks).toContainText(/In dark mode it reads [\d.]+:1 as text on the/);
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('radio', { name: 'Custom colour' })).toBeDisabled();

    await input.fill('#0E7490');
    await expect(checks).toContainText('Dark mode: passes');
    await expect(page.getByRole('radio', { name: 'Custom colour' })).toBeEnabled();
  });

  test('heavy data is capped on Today, Patients, Inquiries, Tasks and Activity with a control to see more', async ({ page }) => {
    await addSample(page, 'Add a heavy sample');
    await page.goto('/today');
    const queue = page.getByRole('list', { name: 'Work queue' });
    await expect(queue.getByRole('listitem')).toHaveCount(8);
    await expect(page.getByText(/^Showing 8 of \d+ follow-ups$/)).toBeVisible();
    await page.getByRole('button', { name: 'Show 8 more' }).first().click();
    await expect(queue.getByRole('listitem')).toHaveCount(16);

    for (const [path, noun] of [
      ['/customers', 'patients'],
      ['/inquiries', 'inquiries'],
      ['/tasks', 'tasks'],
      ['/activity', 'entries'],
    ] as const) {
      await page.goto(path);
      await expect(page.getByText(new RegExp(`^Showing 25 of \\d+ ${noun}$`))).toBeVisible();
      await page.getByRole('button', { name: 'Show 25 more' }).click();
      await expect(page.getByText(new RegExp(`^Showing 50 of \\d+ ${noun}$`))).toBeVisible();
    }
    const tall = await page.evaluate(() => document.getElementById('main')!.scrollHeight);
    expect(tall).toBeLessThan(8000);
  });

  test('reading-width and content pages share one title anchor', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const h1x = async (path: string) => {
      await page.goto(path);
      return page.getByRole('heading', { level: 1 }).evaluate((el) => Math.round(el.getBoundingClientRect().left));
    };
    const content = await h1x('/customers');
    for (const path of ['/activity', '/admin/branding', '/admin/configuration', '/admin/data', '/inquiries/inq_taylor']) expect(await h1x(path), path).toBe(content);
  });

  test('at 390 the active section chip is scrolled into view and focus keeps chips in view', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/admin/branding');
    const row = page.getByRole('navigation', { name: 'Admin pages' });
    const inView = (name: string) =>
      row.getByRole('link', { name }).evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.left >= 0 && r.right <= window.innerWidth;
      });
    await expect.poll(() => inView('Branding')).toBe(true);
    await row.getByRole('link', { name: 'Workspace settings' }).focus();
    await expect.poll(() => inView('Workspace settings')).toBe(true);
    await row.getByRole('link', { name: 'Prototype data' }).focus();
    await expect.poll(() => inView('Prototype data')).toBe(true);
  });

  test('a failed form submit moves focus to the first invalid field', async ({ page }) => {
    await page.goto('/customers');
    await page.getByRole('button', { name: 'New patient' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Create patient' }).click();
    await expect(page.getByRole('dialog').getByLabel('Name')).toBeFocused();
  });

  test('a record that is not on file still has a page heading', async ({ page }) => {
    await page.goto('/customers/cus_missing');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("This patient isn't on file");
    await page.goto('/inquiries/inq_missing');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("This inquiry isn't on file");
  });

  test('long labels stay inside the page at 390 and 1440', async ({ page }) => {
    await addSample(page, 'Add a long-label sample');
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ['/today', '/customers', '/customers/cus_long', '/inquiries/inq_long', '/tasks', '/activity']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} at ${width}`).toBeLessThanOrEqual(0);
      }
    }
  });
});

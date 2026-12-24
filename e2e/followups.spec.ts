import { test, expect, type Page } from '@playwright/test';

/**
 * SIXTH-644 / D04-3: the follow-ups list on Tasks & activity carries severity
 * in text, and completing a row is announced only after the write resolves.
 * Local demo data only.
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

test('follow-ups list shows severity in text and announces a completed row', async ({ page }) => {
  await mockLogin(page);
  await page.goto('/tasks');
  const list = page.getByRole('list', { name: 'Open follow-ups' });
  await expect(list).toBeVisible();
  const first = list.getByRole('listitem').first();
  await expect(first.getByText(/^(Overdue|Due today|Scheduled) · /)).toBeVisible();

  const before = await list.getByRole('listitem').count();
  await first.getByRole('checkbox').click();
  await expect(page.getByRole('status').filter({ hasText: 'Marked done' })).toBeVisible();
  await expect(list.getByRole('listitem')).toHaveCount(before - 1);
});

test('arrow keys move between follow-up rows', async ({ page }) => {
  await mockLogin(page);
  await page.goto('/tasks');
  const boxes = page.getByRole('list', { name: 'Open follow-ups' }).getByRole('checkbox');
  await boxes.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(boxes.nth(1)).toBeFocused();
});

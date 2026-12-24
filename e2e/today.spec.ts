import { test, expect, type Page } from '@playwright/test';

/**
 * SIXTH-640 / D04-1: Today is answer-first, the task list collapses to a
 * "Tasks" row, and "View all tasks" opens the task slide-over (Drawer) that
 * traps focus and returns it to the trigger on Escape. Local demo data only.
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

test('Today shows Sixth first and opens the task slide-over from the Tasks row', async ({ page }) => {
  await mockLogin(page);
  const sixth = page.getByRole('region', { name: 'Sixth briefing' });
  const kpis = page.getByRole('region', { name: 'Today at a glance' });
  await expect(sixth).toBeVisible();
  const sixthBox = await sixth.boundingBox();
  const kpiBox = await kpis.boundingBox();
  expect(sixthBox!.y).toBeLessThan(kpiBox!.y);

  const trigger = page.getByRole('button', { name: 'View all tasks' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'All tasks' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('list', { name: 'All open tasks' }).getByRole('listitem').first()).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('the slide-over is a full-width sheet below 768 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockLogin(page);
  await page.getByRole('button', { name: 'View all tasks' }).click();
  const dialog = page.getByRole('dialog', { name: 'All tasks' });
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(Math.round(box!.width)).toBe(390);
});

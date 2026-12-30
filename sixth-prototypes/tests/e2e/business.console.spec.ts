import { expect, test } from '@playwright/test';
import { asRole, askSixth, dock } from './business.helpers';

test.describe('Shared Sixth console in Business', () => {
  test('proposal inputs show the due time in words, not as an ISO string', async ({ page }) => {
    await page.goto('/today');
    await askSixth(page, 'Follow up with Dana tomorrow');
    const card = dock(page).getByRole('article', { name: /^Proposal:/ });
    const inputs = card.locator('dt', { hasText: 'Inputs' }).locator('+ dd');
    await expect(inputs).toContainText('Due:');
    await expect(inputs).not.toContainText(/\d{4}-\d{2}-\d{2}T/);
    await expect(inputs).toContainText(/\d{1,2}:\d{2}/);
  });

  test('"Ask an admin for access" records a visible, simulated request', async ({ page }) => {
    await page.goto('/today');
    await asRole(page, 'front_office');
    await askSixth(page, 'Summarize the week');
    await dock(page).getByRole('alert').getByRole('button', { name: 'Ask an admin for access' }).click();

    const note = dock(page).getByRole('status').filter({ hasText: 'Access request recorded' });
    await expect(note).toContainText('Sent to workspace admins');
    await expect(note).toContainText('Simulated');

    await page.getByRole('button', { name: /^Notifications, \d+ unread$/ }).click();
    const inbox = page.getByRole('region', { name: 'Notifications' });
    await expect(inbox).toContainText('Access request:');
    await expect(inbox).toContainText('asked through Sixth: “Summarize the week”');
  });
});

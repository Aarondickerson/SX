import { expect, test } from '@playwright/test';
import { asRole, askSixth, dock, navTo } from './business.helpers';

test.describe('Sixth in Business', () => {
  test('proposes in context, waits for confirmation, then shows status and illustrative cost', async ({ page }) => {
    await page.goto('/customers/cus_jordan?tab=follow-ups');
    await expect(page.getByRole('tab', { name: /Follow-ups/ })).toContainText('1');
    await page.getByRole('button', { name: 'Ask Sixth' }).click();

    const card = dock(page).getByRole('article', { name: 'Proposal: Create follow-up' });
    await expect(card).toContainText('Proposal · not applied');
    await expect(card).toContainText('Follow up with Jordan Rivera');
    await expect(card).toContainText('Open record: Jordan Rivera');
    await expect(card).toContainText('$0.01');
    await expect(card).toContainText('illustrative');
    // Nothing is written while the proposal waits.
    await expect(page.getByRole('tab', { name: /Follow-ups/ })).toContainText('1');

    await card.getByRole('button', { name: 'Apply' }).click();
    const done = dock(page).getByRole('status').filter({ hasText: 'Follow-up added' });
    await expect(done).toBeVisible();
    await expect(done).toContainText('Used 1 unit ($0.01, illustrative)');
    await expect(page.getByRole('tab', { name: /Follow-ups/ })).toContainText('2');
  });

  test('a consequential request needs "Confirm and apply" and is never shown as booked', async ({ page }) => {
    await page.goto('/customers/cus_alex');
    await askSixth(page, 'Book an appointment next week');
    const card = dock(page).getByRole('article', { name: 'Proposal: Request appointment' });
    await expect(card).toContainText('stays "Requested"');
    await card.getByRole('button', { name: 'Confirm and apply' }).click();
    await expect(dock(page)).toContainText('Status: Requested, not booked');
    await page.getByRole('tab', { name: /Visits/ }).click();
    await expect(page.locator('section[aria-label="Visits"]')).toContainText('Requested, not booked');
  });

  test('ambiguous and incomplete requests ask instead of guessing', async ({ page }) => {
    await page.goto('/customers/cus_dana');
    await askSixth(page, 'Schedule a follow-up');
    await expect(dock(page).getByRole('alert')).toContainText('Which did you mean?');
    await expect(dock(page).getByRole('button', { name: 'Create follow-up' })).toBeVisible();

    await askSixth(page, 'Follow up with Dana');
    await expect(dock(page).getByRole('alert')).toContainText('Missing or invalid details');
  });

  test('permission, deferred capability and processing failures offer a manual path', async ({ page }) => {
    await page.goto('/today');
    await askSixth(page, 'Publish the campaign');
    await expect(dock(page).getByRole('alert')).toContainText('Not in this prototype yet');
    await expect(dock(page).getByRole('alert')).toContainText('Not supported yet');
    await expect(dock(page).getByRole('alert')).not.toContainText('Not permitted');

    await askSixth(page, 'Summarize the week and email it');
    await dock(page).getByRole('button', { name: /Apply/ }).click();
    await expect(dock(page).getByRole('alert')).toContainText("Sixth couldn't finish");

    await asRole(page, 'front_office');
    await askSixth(page, 'Summarize the week');
    const alert = dock(page).getByRole('alert');
    await expect(alert).toContainText("You can't do that here");
    await expect(alert.getByRole('button', { name: 'Ask an admin for access' })).toBeVisible();
  });

  test('practice system offline and Sixth outage', async ({ page }) => {
    await page.goto('/admin/data');
    await page.getByRole('switch', { name: 'Practice system reachable' }).click();
    await askSixth(page, 'Schedule an appointment for Alex tomorrow');
    const alert = dock(page).getByRole('alert');
    await expect(alert).toContainText('Source unavailable');
    await alert.getByRole('button', { name: 'Do it yourself instead' }).click();
    await expect(page).toHaveURL(/\/schedule$/);
    await expect(page.getByText('Offline. Showing the last sync')).toBeVisible();

    await navTo(page, 'Admin', 'Prototype data');
    await page.getByRole('switch', { name: 'Sixth outage' }).click();
    await askSixth(page, 'Follow up with Dana tomorrow');
    await expect(dock(page).getByRole('alert')).toContainText('Sixth is unavailable right now');
    await expect(dock(page).getByRole('alert')).toContainText('Sixth offline');

    // Today keeps its computed counts but drops Sixth's voice while it is offline.
    await navTo(page, 'Work', 'Today');
    await expect(page.getByRole('region', { name: 'Summary' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Sixth briefing' })).toHaveCount(0);
  });
});

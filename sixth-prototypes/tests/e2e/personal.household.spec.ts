import { expect, test } from '@playwright/test';
import { actAs, ask, demo } from './personal.helpers';

test.describe('Household sharing boundaries', () => {
  test('private records and personal Hubs stay with their owner', async ({ page }) => {
    await demo(page, '/hubs/hub_household');
    await expect(page.getByRole('button', { name: /Birthday gift ideas for Sam/ })).toBeVisible();
    await actAs(page, /Sam Thompson/);
    await expect(page.getByRole('note').filter({ hasText: 'Viewing as Sam Thompson' })).toBeVisible();
    await page.goto('/hubs/hub_household');
    await expect(page.getByRole('button', { name: /Pack Leo’s lunch/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Birthday gift ideas for Sam/ })).toHaveCount(0);
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: /^Journal/ })).toHaveCount(0);
    await page.goto('/hubs/hub_journal');
    await expect(page.getByText('This Hub isn’t available')).toBeVisible();
    await page.getByRole('combobox').first().fill('Slept badly');
    await expect(page.getByRole('option', { name: 'No matches for "Slept badly"' })).toBeVisible();
  });

  test('share and revoke: a shared record and Hub access appear and disappear for the other adult', async ({ page }) => {
    await demo(page, '/hubs/hub_household');
    await page.getByRole('button', { name: /Birthday gift ideas for Sam/ }).click();
    const editor = page.getByRole('dialog', { name: 'Edit' });
    await editor.getByRole('switch', { name: 'Private' }).click();
    await editor.getByRole('checkbox', { name: 'Sam Thompson' }).check();
    await editor.getByRole('button', { name: 'Save' }).click();
    await actAs(page, /Sam Thompson/);
    await page.goto('/hubs/hub_household');
    await expect(page.getByRole('button', { name: /Birthday gift ideas for Sam/ })).toBeVisible();

    await actAs(page, /Maya Thompson/);
    await page.goto('/people');
    await page.getByRole('listitem', { name: 'Sharing for Household' }).getByRole('checkbox', { name: 'Sam' }).click();
    await expect(page.getByRole('alertdialog')).toContainText('Their own records are not deleted');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Revoke access' }).click();
    await actAs(page, /Sam Thompson/);
    await page.goto('/hubs/hub_household');
    await expect(page.getByText('This Hub isn’t available')).toBeVisible();
  });

  test('invites are direct and simulated; acceptance and cancellation work', async ({ page }) => {
    await demo(page, '/people');
    await page.getByLabel('Name').fill('Chris Park');
    await page.getByRole('radio', { name: 'Phone' }).click();
    await page.getByLabel('Phone').fill('12');
    await page.getByRole('button', { name: 'Record invitation' }).click();
    await expect(page.getByText('Enter a phone number like 555-0142.')).toBeVisible();
    await page.getByLabel('Phone').fill('555-0199');
    await page.getByRole('button', { name: 'Record invitation' }).click();
    const chris = page.getByRole('listitem', { name: 'Chris Park' });
    await expect(chris).toContainText('invited by phone');
    await expect(page.getByText(/no text was sent/i).first()).toBeVisible();
    await chris.getByRole('button', { name: 'Simulate acceptance' }).click();
    await expect(chris).toContainText('Active');
    await page.getByRole('listitem', { name: 'Rosa Diaz' }).getByRole('button', { name: 'Cancel invite' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel invitation' }).click();
    await expect(page.getByRole('listitem', { name: 'Rosa Diaz' })).toHaveCount(0);
    await expect(page.getByText(/no public profile, search, feed or messaging/i)).toBeVisible();
  });

  test('simulated child: cannot invite or bill; additions to shared Hubs wait for an adult', async ({ page }) => {
    await demo(page);
    await actAs(page, /Leo Thompson/);
    await page.goto('/people');
    await expect(page.getByRole('note').filter({ hasText: 'Inviting people' })).toBeVisible();
    await page.goto('/plan');
    await expect(page.getByRole('note').filter({ hasText: 'Billing and usage' })).toBeVisible();
    await page.goto('/hubs/hub_household');
    await page.getByLabel('New item title').fill('Sleepover Friday');
    await page.getByRole('button', { name: 'Add', exact: true }).last().click();
    await expect(page.getByText('Waiting for approval')).toBeVisible();
    const panel = await ask(page, 'Import the trash pickup schedule');
    await expect(panel.getByRole('alert')).toContainText('Not permitted');
    await panel.getByRole('button', { name: 'Ask an adult in your household' }).click();

    await actAs(page, /Maya Thompson/);
    await page.goto('/today');
    await page.getByRole('button', { name: 'Approve' }).click();
    await page.goto('/hubs/hub_household');
    await expect(page.getByRole('button', { name: /Sleepover Friday/ })).toBeVisible();
    await expect(page.getByText('Waiting for approval')).toHaveCount(0);
  });
});

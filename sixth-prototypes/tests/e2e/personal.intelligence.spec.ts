import { expect, test } from '@playwright/test';
import { ask, demo, sixth } from './personal.helpers';

test.describe('Contextual intelligence', () => {
  test('school newsletter: review each date, change who is responsible, confirm, then see it on the shared calendar', async ({ page }) => {
    await demo(page, '/import');
    await page.getByRole('button', { name: 'Read with Sixth' }).click();
    const proposal = sixth(page).getByRole('article', { name: /Proposal: Import dates/ });
    await expect(proposal).toContainText('Maple Grove Elementary newsletter');
    await expect(proposal).toContainText('$0.06');
    await proposal.getByRole('checkbox', { name: /Keep "Picture day"/ }).uncheck();
    await proposal.getByLabel('Who is responsible for Pack lunch for the field trip').selectOption('mem_maya');
    await proposal.getByRole('button', { name: 'Confirm and apply' }).click();
    await expect(sixth(page).getByRole('status').filter({ hasText: 'Added 5 dates to Household, shared with the household' })).toBeVisible();
    await page.goto('/hubs/hub_household');
    await page.getByRole('radio', { name: 'List' }).click();
    await expect(page.getByRole('button', { name: /Pack lunch for the field trip.*Maya/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Picture day/ })).toHaveCount(0);
    await page.goto('/plan');
    await expect(page.getByTestId('usage-figure')).toHaveText('32 / 200 units');
  });

  test('trash schedule import and undo', async ({ page }) => {
    await demo(page, '/import');
    await page.getByRole('button', { name: 'Import with Sixth' }).click();
    await sixth(page).getByRole('button', { name: 'Confirm and apply' }).click();
    await expect(sixth(page).getByRole('status').filter({ hasText: /Added \d+ dates/ })).toBeVisible();
    await page.getByRole('button', { name: 'Undo import' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Remove dates' }).click();
    await expect(page.getByText('Nothing imported yet.')).toBeVisible();
  });

  test('races within a radius, a goal with milestones, journal and money, renewal reminder, follows', async ({ page }) => {
    await demo(page);
    let panel = await ask(page, 'Find 5K races within 20 miles');
    const races = panel.getByRole('list', { name: 'Items to review' }).getByRole('listitem');
    await expect(races).toHaveCount(3);
    await expect(panel.getByRole('button', { name: 'Apply' })).toBeDisabled();
    await panel.getByRole('checkbox', { name: /Keep "Creekside Winter 5K"/ }).check();
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Creekside Winter 5K' })).toBeVisible();

    panel = await ask(page, 'Run a 5K under 28 minutes by March');
    await expect(panel.getByRole('list', { name: 'Items to review' }).getByRole('listitem')).toHaveCount(3);
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Goal set' })).toBeVisible();

    panel = await ask(page, 'Spent $14 on lunch');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Logged $14.00' })).toBeVisible();
    panel = await ask(page, 'Journal: a calm day, good run');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Private entry added to your Journal' })).toBeVisible();

    await page.goto('/today');
    await page.getByRole('button', { name: 'Remind me before' }).click();
    await sixth(page).getByRole('button', { name: 'Apply' }).click();
    await expect(sixth(page).getByRole('status').filter({ hasText: /reminded 3 days before Streamly/ })).toBeVisible();
    await expect(page.getByText('Reminder set 3 days before')).toBeVisible();

    panel = await ask(page, 'Follow jazz concerts within 10 miles');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await page.goto('/follows');
    const jazz = page.getByRole('listitem', { name: /Follow Jazz concerts/ });
    await expect(jazz).toContainText('Riverside Jazz Club calendar');
    await expect(jazz).not.toContainText('Lakeshore Jazz Weekend');
    const horror = page.getByRole('listitem', { name: 'Follow Horror films' });
    await expect(horror).toContainText('Disclosure:');
    await horror.getByRole('button', { name: 'Add to calendar' }).first().click();
    await expect(page.getByRole('alertdialog')).toContainText('You don’t have a Going out Hub yet');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Create Going out and add' }).click();
    await expect(horror).toContainText('On your calendar');
  });

  test('errors and recovery: missing detail, ambiguity, blocked surface, damaged scan, unavailable source, outage', async ({ page }) => {
    await demo(page);
    let panel = await ask(page, 'Remind me to call mom');
    await expect(panel.getByRole('alert')).toContainText('Missing or invalid details');

    panel = await ask(page, 'add the race');
    await expect(panel.getByRole('alert')).toContainText('Ambiguous request');
    await panel.getByRole('alert').getByRole('button').first().click();
    await expect(panel.getByRole('alert')).toContainText('When is required');

    panel = await ask(page, 'Invite Rosa to the household');
    await expect(panel.getByRole('alert')).toContainText('Not permitted');
    await panel.getByRole('alert').getByRole('button', { name: /yourself|manually|by hand/i }).click();
    await expect(page).toHaveURL(/\/people$/);

    panel = await ask(page, 'Import dates from the scanned school newsletter');
    await panel.getByRole('button', { name: 'Confirm and apply' }).click();
    await expect(panel.getByRole('alert')).toContainText('Processing failed');
    await panel.getByRole('alert').getByRole('button', { name: /Try again|Retry/ }).click();
    await expect(panel.getByRole('article', { name: /^Proposal/ })).toBeVisible();

    await page.goto('/settings');
    await page.getByRole('switch', { name: 'Maple Grove Elementary newsletter' }).click();
    panel = await ask(page, 'Read the school newsletter and add the dates');
    await expect(panel.getByRole('alert')).toContainText('Source unavailable');

    await page.getByRole('switch', { name: 'Sixth outage' }).click();
    await expect(panel.getByRole('note')).toContainText('Sixth is offline');
    await panel.getByRole('link', { name: 'Add dates by hand' }).click();
    await expect(page).toHaveURL(/\/import$/);
    await page.getByLabel('What', { exact: true }).fill('Picture day');
    await page.getByLabel('When', { exact: true }).fill(new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10) + 'T08:30');
    await page.getByRole('button', { name: 'Add date' }).click();
    await page.goto('/hubs/hub_household');
    await expect(page.getByRole('button', { name: /Picture day/ })).toBeVisible();
  });

  test('discarding a proposal changes nothing', async ({ page }) => {
    await demo(page);
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('sixth.px.personal.v3.state')!).records.length);
    const panel = await ask(page, 'Spent $9 on coffee');
    await panel.getByRole('button', { name: 'Discard' }).click();
    await expect(panel.getByRole('article', { name: /^Proposal/ })).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sixth.px.personal.v3.state')!).records.length)).toBe(before);
  });

  test('mobile: Sixth sheet proposes and applies', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await demo(page);
    const panel = await ask(page, 'Spent $6 on coffee');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Logged $6.00' })).toBeVisible();
  });
});

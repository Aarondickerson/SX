import { expect, test } from '@playwright/test';
import { ask, demo, patchState } from './personal.helpers';

test.describe('Simulated billing controls', () => {
  test('all figures illustrative; trial start and cancel keep every record', async ({ page }) => {
    await demo(page, '/plan');
    await expect(page.getByText(/Illustrative — not a final price/).first()).toBeVisible();
    const records = await page.evaluate(() => JSON.parse(localStorage.getItem('sixth.px.personal.v3.state')!).records.length);
    await page.getByRole('button', { name: 'Start 30-day trial' }).click();
    await expect(page.getByTestId('plan-tier')).toHaveText('Membership trial');
    await page.getByRole('button', { name: 'Cancel trial' }).click();
    await expect(page.getByRole('alertdialog')).toContainText(`All ${records} of your records`);
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel and keep my records' }).click();
    await expect(page.getByTestId('plan-tier')).toHaveText('Free');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sixth.px.personal.v3.state')!).records.length)).toBe(records);
  });

  test('allowance used up: Sixth is blocked with recovery; a prepaid top-up unblocks it; manual stays free', async ({ page }) => {
    await demo(page);
    await patchState(page, "return { ...s, plan: { ...s.plan, usage: [{ id: 'u_fix', at: new Date().toISOString(), label: 'Fixture', units: 200, cost: 200, paidFrom: 'allowance' }] } };");
    let panel = await ask(page, 'Spent $14 on lunch');
    await expect(panel).toContainText('Your complimentary allowance is used up');
    await expect(panel.getByRole('button', { name: 'Apply' })).toBeDisabled();
    await panel.getByRole('button', { name: 'Add funds or turn on pay as you go' }).click();
    await expect(page).toHaveURL(/\/plan$/);

    await page.getByRole('button', { name: 'Add $5.00' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Authorize test card' }).click();
    await page.getByRole('button', { name: 'Add $5.00' }).click();
    await expect(page.getByTestId('prepaid')).toHaveText('$5.00');

    panel = await ask(page, 'Spent $14 on lunch');
    await expect(panel).toContainText('Paid from: Prepaid balance');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Logged $14.00' })).toBeVisible();
    await expect(page.getByTestId('prepaid')).toHaveText('$4.99');
    await expect(page.getByRole('row', { name: /Log spending/ }).first()).toContainText('Prepaid balance');

    await page.goto('/hubs/hub_money');
    await page.getByRole('radio', { name: 'List' }).click();
    await page.getByLabel('New item title').fill('Coffee beans');
    await page.getByRole('button', { name: 'Add', exact: true }).last().click();
    await expect(page.getByRole('button', { name: /Coffee beans/ })).toBeVisible();
  });

  test('pay as you go needs authorization and respects the monthly limit; high usage alerts', async ({ page }) => {
    await demo(page, '/plan');
    await patchState(page, "return { ...s, plan: { ...s.plan, alertAt: 0.8, usage: [{ id: 'u_fix', at: new Date().toISOString(), label: 'Fixture', units: 159, cost: 159, paidFrom: 'allowance' }] } };");
    await page.goto('/today');
    let panel = await ask(page, 'Spent $3 on parking');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByRole('button', { name: /Notifications, \d+ unread/ })).toBeVisible();
    await page.getByRole('button', { name: /Notifications/ }).click();
    await expect(page.getByRole('region', { name: 'Notifications' })).toContainText('of your Sixth allowance');

    await patchState(page, "return { ...s, plan: { ...s.plan, usage: [{ id: 'u_fix', at: new Date().toISOString(), label: 'Fixture', units: 200, cost: 200, paidFrom: 'allowance' }] } };");
    await page.goto('/plan');
    await page.getByRole('switch', { name: 'Pay as you go' }).click();
    await expect(page.getByRole('alertdialog')).toContainText('no card details are collected');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Authorize test card' }).click();
    await page.getByRole('switch', { name: 'Pay as you go' }).click();
    await page.getByLabel('Monthly limit').selectOption('500');
    panel = await ask(page, 'Spent $4 on snacks');
    await expect(panel).toContainText('Paid from: Pay as you go');
    await patchState(page, "return { ...s, plan: { ...s.plan, usage: [...s.plan.usage, { id: 'u_payg', at: new Date().toISOString(), label: 'Fixture', units: 500, cost: 500, paidFrom: 'payg' }] } };");
    panel = await ask(page, 'Spent $4 on snacks');
    await expect(panel).toContainText('over the monthly limit');
  });
});

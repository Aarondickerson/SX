import { expect, test } from '@playwright/test';
import { ask, demo } from './personal.helpers';

test.describe('Onboarding and Hub generation', () => {
  test('account → intents → approve, rename and remove proposed Hubs → personalized Today', async ({ page }) => {
    await page.goto('/welcome');
    await page.getByLabel('Your name').fill('Jordan Avery');
    await page.getByLabel('Email').fill('jordan@example.test');
    await page.getByRole('button', { name: 'Create account and start' }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByTestId('readiness')).toHaveText('0% ready');
    await expect(page.getByTestId('elapsed')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Propose my Hubs' })).toBeDisabled();

    await page.getByRole('button', { name: 'Train for a race' }).click();
    await page.getByRole('button', { name: 'Watch spending and renewals' }).click();
    await page.getByLabel(/Or say it in your own words/).fill('two kids in school and a lot of chores');
    await expect(page.getByTestId('readiness')).toHaveText('20% ready');
    await page.getByRole('button', { name: 'Propose my Hubs' }).click();

    const proposed = page.getByRole('list', { name: 'Proposed Hubs' });
    await expect(proposed.getByRole('listitem')).toHaveCount(4);
    await expect(proposed).toContainText('Why:');
    await page.getByRole('button', { name: 'Remove Money' }).click();
    await page.getByLabel('Name for the school Hub').fill('Leo’s school');
    await proposed.getByRole('listitem', { name: /Running/ }).getByRole('button', { name: /Habits/ }).click();
    await page.getByRole('button', { name: 'Approve 3 Hubs' }).click();

    await page.getByRole('radio', { name: /Sage/ }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByLabel('Name').fill('Sam Rivera');
    await page.getByLabel('Email').fill('sam@example.test');
    await page.getByRole('button', { name: 'Record invitation' }).click();
    await expect(page.getByRole('list', { name: 'Pending invitations' })).toContainText('Sam Rivera');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('list', { name: 'Hubs to create' }).getByRole('listitem')).toHaveCount(3);
    await page.getByRole('button', { name: 'Create my Today' }).click();

    await expect(page).toHaveURL(/\/today$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Jordan');
    const hubs = page.getByRole('list', { name: 'Your Hubs' });
    const hubLinks = hubs.getByRole('link', { name: /^(?!Add a Hub)/ });
    await expect(hubLinks).toHaveText([/^Running/, /^Leo’s school/, /^Household/]);
    await expect(hubs).not.toContainText('Money');
    await expect(page.getByText('Finish setting up')).toBeVisible();
    await page.reload();
    await expect(hubLinks).toHaveCount(3);
  });

  test('onboarding resumes where it left off and can go back', async ({ page }) => {
    await page.goto('/welcome');
    await page.getByLabel('Your name').fill('Ana');
    await page.getByLabel('Email').fill('ana@example.test');
    await page.getByRole('button', { name: 'Create account and start' }).click();
    await page.getByRole('button', { name: 'Journal and build habits' }).click();
    await page.getByRole('button', { name: 'Propose my Hubs' }).click();
    await page.reload();
    await expect(page.getByRole('heading', { name: /Sixth suggests 1 Hub/ })).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByRole('button', { name: 'Journal and build habits' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('Sixth generates a Hub: review, remove one, apply, and it appears in navigation', async ({ page }) => {
    await demo(page, '/library');
    const panel = await ask(page, 'Set up hubs for running and money');
    const proposal = panel.getByRole('article', { name: /Proposal: Create Hubs/ });
    await expect(proposal).toContainText('Why:');
    await proposal.getByRole('button', { name: 'Remove Money' }).click();
    await proposal.getByLabel('Name for the running Hub').fill('Trail runs');
    await expect(proposal).toContainText('Paid from: Complimentary allowance');
    await proposal.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Created Trail runs' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /^Trail runs/ })).toBeVisible();
  });

  test('Library: create from a template, configure, then remove with confirmation', async ({ page }) => {
    await demo(page, '/library');
    await page.getByRole('button', { name: 'Use the School template' }).click();
    const dialog = page.getByRole('dialog', { name: /New School Hub/ });
    await dialog.getByLabel('Name').fill('');
    await dialog.getByRole('button', { name: 'Create Hub' }).click();
    await expect(dialog.getByRole('alert')).toHaveText('Give the Hub a name.');
    await dialog.getByLabel('Name').fill('Maple Grove');
    await dialog.getByRole('button', { name: 'Create Hub' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maple Grove');

    await page.getByRole('button', { name: 'Hub settings' }).click();
    const drawer = page.getByRole('dialog', { name: 'Hub settings' });
    await drawer.getByLabel('Name').fill('Maple Grove Elementary');
    await drawer.getByRole('checkbox', { name: 'Notes' }).check();
    await drawer.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maple Grove Elementary');

    await page.getByRole('button', { name: 'Hub settings' }).click();
    await page.getByRole('dialog', { name: 'Hub settings' }).getByRole('button', { name: 'Remove Hub' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Remove Hub' }).click();
    await expect(page).toHaveURL(/\/library$/);
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Maple Grove/ })).toHaveCount(0);
  });
});

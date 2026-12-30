import { expect, test } from '@playwright/test';
import { demo, sixth } from './personal.helpers';

test.describe('Personal launch and navigation', () => {
  test('first launch requires an account; functional pages redirect to the welcome preview', async ({ page }) => {
    await page.goto('/today');
    await expect(page).toHaveURL(/\/welcome$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('organized around you');
    await page.getByRole('button', { name: 'Create account and start' }).click();
    await expect(page.getByText('Enter your name.')).toBeVisible();
    await expect(page.getByText(/Enter an email/)).toBeVisible();
  });

  test('demo household: own shell, every place reachable, no Business rail', async ({ page }) => {
    await demo(page);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Maya');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Operations' })).toHaveCount(0);
    const places: [string, RegExp][] = [
      ['Library', /Build your Hubs/],
      ['Follows', /Things you follow/],
      ['Import', /Bring in schedules/],
      ['People & sharing', /Your household/],
      ['Brand kit', /Make it yours/],
      ['Plan & usage', /Plan & usage/],
      ['Settings', /Settings/],
      ['Compare concepts', /Compare concepts/],
    ];
    for (const [link, heading] of places) {
      await nav.getByRole('link', { name: link }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    }
    for (const hub of ['Running', 'Household', 'Journal', 'Money']) {
      await nav.getByRole('link', { name: new RegExp(`^${hub}`) }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(hub);
    }
    await expect(page.getByRole('button', { name: 'Open Sixth' })).toBeVisible();
  });

  test('search finds records, Hubs and people the member can see', async ({ page }) => {
    await demo(page);
    await page.getByRole('combobox').first().fill('Streamly');
    await expect(page.getByRole('option', { name: /Streamly/ }).first()).toBeVisible();
    await page.getByRole('option', { name: /Streamly/ }).first().click();
    await expect(page).toHaveURL(/\/hubs\/hub_money\?record=/);
    await expect(page.getByRole('dialog').getByLabel(/^Title/)).toHaveValue('Streamly subscription');
  });

  test('notifications open in context and can be marked read', async ({ page }) => {
    await demo(page);
    await page.getByRole('button', { name: /Notifications, \d unread/ }).click();
    const region = page.getByRole('region', { name: 'Notifications' });
    await expect(region).toContainText('In-app only');
    await region.getByRole('button', { name: 'Mark all read' }).click();
    await expect(page.getByRole('button', { name: 'Notifications' })).toBeVisible();
  });

  test('theme persists separately from Business', async ({ page }) => {
    await demo(page);
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => localStorage.getItem('sixth.px.personal.theme'))).toBe('dark');
  });

  test('persistence and reset: changes survive reload; reset offers onboarding or the demo', async ({ page }) => {
    await demo(page, '/hubs/hub_household');
    await page.getByLabel('New item title').fill('Fix the porch light');
    await page.getByRole('button', { name: 'Add', exact: true }).last().click();
    await page.reload();
    await expect(page.getByRole('button', { name: /Fix the porch light/ })).toBeVisible();
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Load the demo household' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Load demo' }).click();
    await page.goto('/hubs/hub_household');
    await expect(page.getByRole('button', { name: /Fix the porch light/ })).toHaveCount(0);
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Start over from onboarding' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Start over' }).click();
    await expect(page).toHaveURL(/\/welcome$/);
  });

  test('unknown Hub and unknown page show recoverable states', async ({ page }) => {
    await demo(page, '/hubs/nope');
    await expect(page.getByText('This Hub isn’t available')).toBeVisible();
    await page.getByRole('link', { name: 'Back to Today' }).click();
    await expect(page).toHaveURL(/\/today$/);
    await page.goto('/no-such-page');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });

  test('mobile: bottom navigation, drawer navigation and Sixth as a sheet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await demo(page);
    const bottom = page.locator('nav').filter({ has: page.getByRole('link', { name: 'Library' }) }).last();
    await bottom.getByRole('link', { name: 'Library' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build your Hubs');
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'Plan & usage' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plan & usage');
    await page.getByRole('button', { name: 'Open Sixth' }).click();
    await expect(page.getByRole('dialog', { name: 'Sixth' })).toBeVisible();
    await expect(sixth(page)).toBeVisible();
  });
});

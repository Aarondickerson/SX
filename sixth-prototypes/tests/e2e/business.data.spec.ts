import { expect, test } from '@playwright/test';
import { navTo } from './business.helpers';

test.describe('Records, persistence and recovery', () => {
  test('create, validate, duplicate check, edit and delete a person', async ({ page }) => {
    await page.goto('/customers');
    await page.getByRole('button', { name: 'New patient' }).click();
    const d = page.getByRole('dialog', { name: 'New patient' });
    await d.getByRole('button', { name: 'Create patient' }).click();
    await expect(d).toContainText('Enter a name.');

    await d.getByLabel('Name').fill('Jordan Rivera');
    await d.getByLabel('Phone').fill('(281) 555-0140');
    await expect(d.getByRole('alert')).toContainText('This looks like someone already on file.');
    await d.getByLabel('Name').fill('Robin Vale');
    await d.getByLabel('Phone').fill('(281) 555-0177');
    await d.getByRole('button', { name: 'Create patient' }).click();
    await expect(page).toHaveURL(/\/customers\/cus_/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Robin Vale');

    await page.getByRole('button', { name: 'Edit' }).click();
    const e = page.getByRole('dialog', { name: 'Edit Robin Vale' });
    await e.getByLabel('Status').selectOption('active');
    await e.getByRole('button', { name: 'Save changes' }).click();
    await expect(e).toBeHidden();
    await expect(page.locator('header').filter({ hasText: 'Robin Vale' })).toContainText('Active');

    await page.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete record' }).click();
    await expect(page).toHaveURL(/\/customers$/);
    await expect(page.getByRole('list', { name: 'Patients' })).not.toContainText('Robin Vale');
  });

  test('search and filters, with an empty state that clears', async ({ page }) => {
    await page.goto('/customers');
    const list = page.getByRole('list', { name: 'Patients' });
    await page.getByLabel('Search patients').fill('0140');
    await expect(list.getByRole('link')).toHaveCount(1);
    await expect(list).toContainText('Jordan Rivera');
    await page.getByLabel('Search patients').fill('zzz');
    await expect(page.getByText('No matches')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await page.getByRole('radio', { name: /^New/ }).click();
    for (const s of await list.getByRole('link').all()) await expect(s).toContainText('New');

    await page.goto('/tasks?view=overdue');
    await expect(page.getByRole('radio', { name: /Overdue/ })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('list', { name: 'Tasks' })).toContainText('Overdue');
  });

  test('follow-up edits persist across reload, and reset restores the seed', async ({ page }) => {
    await page.goto('/tasks');
    await page.getByRole('button', { name: 'New follow-up' }).click();
    const d = page.getByRole('dialog', { name: 'New follow-up' });
    await d.getByLabel('Follow-up').fill('Order more fluoride varnish');
    await d.getByRole('button', { name: 'Create follow-up' }).click();
    await expect(d).toBeHidden();
    await page.reload();
    await expect(page.getByRole('list', { name: 'Tasks' })).toContainText('Order more fluoride varnish');

    await navTo(page, 'Admin', 'Prototype data');
    await page.getByRole('button', { name: 'Reset to seed data' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Reset data' }).click();
    await page.goto('/tasks');
    await expect(page.getByRole('list', { name: 'Tasks' })).not.toContainText('Order more fluoride varnish');
  });

  test('a failed load shows an error with retry', async ({ page }) => {
    await page.goto('/admin/data');
    await page.getByLabel('Page to fail').selectOption('today');
    await page.getByRole('button', { name: 'Fail the next Today load' }).click();
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Work' }).click();
    await expect(page.getByRole('alert').filter({ hasText: "Couldn't load Today" })).toBeVisible();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('list', { name: 'Work queue' })).toBeVisible();
  });

  test('a failed save changes nothing and retry succeeds', async ({ page }) => {
    await page.goto('/admin/data');
    await page.getByRole('button', { name: 'Fail the next save' }).click();
    await navTo(page, 'Work', 'Today');
    const queue = page.getByRole('list', { name: 'Work queue' });
    const box = queue.getByRole('checkbox', { name: /Priya Shah — Insurance follow-up/ });
    await box.click();
    await expect(page.getByText("Couldn't save. Your changes are still here.")).toBeVisible();
    await expect(box).not.toBeChecked();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(box).toBeChecked();
  });

  test('a practice-system failure on an appointment request can be retried', async ({ page }) => {
    await page.goto('/admin/data');
    await page.getByRole('button', { name: 'Fail the next practice-system call' }).click();
    await navTo(page, 'Operations', 'Schedule');
    await page.getByRole('button', { name: 'Request appointment' }).click();
    const form = page.getByRole('dialog', { name: 'Request appointment' });
    await form.getByLabel(/^Patient/).selectOption({ label: 'Dana Lowe' });
    await form.getByRole('button', { name: 'Review request' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Send request' }).click();
    await expect(form).toContainText("The practice system didn't respond. Nothing was sent.");
    await form.getByRole('button', { name: 'Try again' }).click();
    await expect(form).toBeHidden();
    await expect(page.getByRole('list', { name: 'Upcoming schedule' }).or(page.getByLabel('Upcoming schedule'))).toContainText('Dana Lowe');
  });
});

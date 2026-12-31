import { expect, test } from '@playwright/test';
import { demo } from './personal.helpers';

test.describe('Hub Views over the same records', () => {
  test('List, Board, Calendar, Agenda and Widget show the same record; an edit shows everywhere', async ({ page }) => {
    await demo(page, '/hubs/hub_household');
    await page.getByLabel('New item title').fill('Return library books');
    await page.getByLabel('New item type').selectOption('task');
    await page.getByLabel('New item date').fill(new Date(Date.now() + 86_400_000).toISOString().slice(0, 10) + 'T10:00');
    await page.getByRole('button', { name: 'Add', exact: true }).last().click();

    await expect(page.getByTestId('view-list')).toContainText('Return library books');
    await page.getByRole('radio', { name: 'Board' }).click();
    const todo = page.getByRole('region', { name: 'To do' });
    await expect(todo).toContainText('Return library books');
    await todo.getByRole('button', { name: 'Move Return library books to In progress' }).click();
    await expect(page.getByRole('region', { name: 'In progress' })).toContainText('Return library books');

    await page.getByRole('radio', { name: 'Agenda' }).click();
    await expect(page.getByTestId('view-agenda')).toContainText('Return library books');
    await page.getByRole('radio', { name: 'Calendar' }).click();
    await expect(page.getByTestId('view-calendar')).toBeVisible();
    await page.getByRole('radio', { name: 'Widget' }).click();
    await expect(page.getByTestId('view-widget')).toContainText('Open');

    await page.getByRole('radio', { name: 'List' }).click();
    await page.getByRole('button', { name: /Return library books/ }).click();
    const editor = page.getByRole('dialog', { name: 'Edit' });
    await editor.getByLabel('Title').fill('Return library books (3)');
    await editor.getByRole('button', { name: 'Save' }).click();
    await page.getByRole('radio', { name: 'Board' }).click();
    await expect(page.getByRole('region', { name: 'In progress' })).toContainText('Return library books (3)');
    const count = await page.evaluate(() => JSON.parse(localStorage.getItem('sixth.px.personal.v3.state')!).records.filter((r: { title: string }) => r.title.startsWith('Return library')).length);
    expect(count).toBe(1);
  });

  test('the chosen view persists per Hub', async ({ page }) => {
    await demo(page, '/hubs/hub_household');
    await page.getByRole('radio', { name: 'Calendar' }).click();
    await page.reload();
    await expect(page.getByRole('radio', { name: 'Calendar' })).toBeChecked();
    await page.goto('/hubs/hub_journal');
    await expect(page.getByRole('radio', { name: 'Calendar' })).toHaveCount(0);
  });

  test('record CRUD with validation, delete confirmation, and filters with an empty state', async ({ page }) => {
    await demo(page, '/hubs/hub_household');
    await page.getByRole('button', { name: 'Add', exact: true }).first().click();
    const editor = page.getByRole('dialog', { name: /New / });
    await editor.getByRole('button', { name: 'Add' }).click();
    await expect(editor.getByText('Give it a title.')).toBeVisible();
    await editor.getByLabel('Title').fill('Call the plumber');
    await editor.getByRole('button', { name: 'Add' }).click();
    await page.getByLabel('Search this Hub').fill('plumber');
    await expect(page.getByTestId('view-list').getByRole('listitem')).toHaveCount(1);
    await page.getByLabel('Search this Hub').fill('zzz');
    await expect(page.getByText('No matches')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).first().click();
    await page.getByRole('button', { name: /Call the plumber/ }).click();
    await page.getByRole('dialog', { name: 'Edit' }).getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('button', { name: /Call the plumber/ })).toHaveCount(0);
  });

  test('mobile: views switch and the editor opens as a sheet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await demo(page, '/hubs/hub_running');
    for (const v of ['Board', 'Calendar', 'Agenda', 'Widget', 'List']) {
      await page.getByRole('radio', { name: v }).click();
      await expect(page.getByTestId(`view-${v.toLowerCase()}`)).toBeVisible();
    }
    await page.getByTestId('view-list').getByRole('button').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });
});

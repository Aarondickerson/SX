import { expect, test, type Page } from '@playwright/test';
import { navTo } from './business.helpers';

const bell = (page: Page) => page.getByRole('button', { name: /^Notifications/ });
const panel = (page: Page) => page.getByRole('region', { name: 'Notifications' });

async function commitSettings(page: Page) {
  await page.getByRole('button', { name: 'Commit', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Commit changes' }).click();
  await expect(page.getByRole('heading', { name: 'No pending changes' })).toBeVisible();
}

test.describe('Duplicate warning', () => {
  test('an inquiry with the exact full name of someone on file holds "create new"', async ({ page }) => {
    await page.goto('/inquiries');
    await page.getByRole('button', { name: 'Add test inquiry' }).click();
    const form = page.getByRole('dialog', { name: 'Add test inquiry' });
    await form.getByLabel('Name').fill('Morgan Ellis');
    await form.getByLabel('Phone').fill('(281) 555-0111');
    await form.getByLabel('What they asked for').fill('Wants a cleaning');
    await form.getByRole('button', { name: 'Add inquiry' }).click();
    await page.getByRole('list', { name: 'Inquiries' }).getByRole('link', { name: /Morgan Ellis/ }).click();

    const matches = page.getByRole('list', { name: 'Possible matches' });
    await expect(matches).toContainText('Same name');
    await expect(matches).toContainText('Full name matches exactly');
    const create = page.getByRole('button', { name: 'Create new patient' });
    await expect(create).toBeDisabled();
    await page.getByRole('checkbox', { name: 'I checked: this is a different person' }).click();
    await expect(create).toBeEnabled();
  });

  test('the new-patient form warns about an exact full-name match before save', async ({ page }) => {
    await page.goto('/customers');
    await page.getByRole('button', { name: 'New patient' }).click();
    const form = page.getByRole('dialog', { name: 'New patient' });
    await form.getByLabel('Name').fill('Priya Shah');
    await form.getByLabel('Phone').fill('(281) 555-0999');
    await expect(form.getByRole('alert')).toContainText('This looks like someone already on file');
    await form.getByRole('button', { name: 'Create patient' }).click();
    await expect(form).toBeVisible();
    await page.goto('/customers');
    await expect(page.getByRole('list', { name: 'Patients' }).getByRole('link', { name: /Priya Shah/ })).toHaveCount(1);
  });

  test('a partial name match alone does not hold "create new"', async ({ page }) => {
    await page.goto('/inquiries');
    await page.getByRole('button', { name: 'Add test inquiry' }).click();
    const form = page.getByRole('dialog', { name: 'Add test inquiry' });
    await form.getByLabel('Name').fill('Morgan Fields');
    await form.getByLabel('Phone').fill('(281) 555-0112');
    await form.getByLabel('What they asked for').fill('Question about hours');
    await form.getByRole('button', { name: 'Add inquiry' }).click();
    await page.getByRole('list', { name: 'Inquiries' }).getByRole('link', { name: /Morgan Fields/ }).click();
    await expect(page.getByRole('button', { name: 'Create new patient' })).toBeEnabled();
  });
});

test.describe('Live notifications', () => {
  test('the overdue notice clears once the overdue follow-ups are done', async ({ page }) => {
    await page.goto('/today');
    await bell(page).click();
    await expect(panel(page)).toContainText('2 follow-ups are overdue');
    // The notice is dated, not just timed, since the follow-ups fell due on an earlier day.
    await expect(panel(page).getByRole('listitem').filter({ hasText: 'overdue' })).toContainText(/[A-Z][a-z]{2} \d{1,2}, \d{1,2}:\d{2}/);
    await page.keyboard.press('Escape');
    await expect(bell(page)).toBeFocused();

    const queue = page.getByRole('list', { name: 'Work queue' });
    await queue.getByRole('checkbox', { name: /Priya Shah — Insurance follow-up/ }).click();
    await expect(queue.getByRole('checkbox', { name: /Priya Shah — Insurance follow-up/ })).toBeChecked();
    await bell(page).click();
    await expect(panel(page)).toContainText('1 follow-up is overdue');
    await page.keyboard.press('Escape');
    await queue.getByRole('checkbox', { name: /Jordan Rivera — Confirm appointment/ }).click();
    await expect(queue.getByRole('checkbox', { name: /Jordan Rivera — Confirm appointment/ })).toBeChecked();
    await bell(page).click();
    await expect(panel(page)).not.toContainText('overdue');
  });

  test('the workspace setting turns the overdue notice off and on', async ({ page }) => {
    await page.goto('/admin/workspace');
    await bell(page).click();
    await expect(panel(page)).toContainText('2 follow-ups are overdue');
    await page.keyboard.press('Escape');

    await page.getByRole('switch', { name: 'Notify owners about overdue follow-ups' }).click();
    await commitSettings(page);
    await bell(page).click();
    await expect(panel(page)).not.toContainText('overdue');
    await page.keyboard.press('Escape');

    await page.getByRole('switch', { name: 'Notify owners about overdue follow-ups' }).click();
    await commitSettings(page);
    await bell(page).click();
    await expect(panel(page)).toContainText('2 follow-ups are overdue');
  });
});

test.describe('Focus and links', () => {
  test('focus moves to the new page heading after navigation', async ({ page }) => {
    await page.goto('/today');
    await expect(page.getByRole('heading', { level: 1 })).not.toBeFocused();
    await page.getByRole('navigation', { name: 'Work sections' }).getByRole('link', { name: 'Inquiries' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Inquiries' })).toBeFocused();
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Operations' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  });

  test('linking an inquiry moves focus to the follow-up step', async ({ page }) => {
    await page.goto('/inquiries/inq_jrivera');
    await page.getByRole('button', { name: 'Link to Jordan Rivera' }).click();
    await expect(page.getByRole('heading', { name: 'Assign a follow-up' })).toBeFocused();
  });

  test('activity entries link to the record', async ({ page }) => {
    await page.goto('/activity');
    await page.getByRole('list', { name: 'Workspace activity' }).getByRole('link', { name: 'Jordan Rivera' }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jordan Rivera');
  });

  test("the branding preview's opposite-theme card uses that theme's Sixth colour", async ({ page }) => {
    await page.goto('/admin/branding');
    const colourIn = (card: string) =>
      page.locator('figure', { has: page.getByText(card, { exact: true }) }).getByText('Sixth', { exact: true }).evaluate((el) => getComputedStyle(el).color);
    expect(await colourIn('Dark')).toBe('rgb(111, 168, 255)');
    expect(await colourIn('Light')).toBe('rgb(29, 78, 216)');
  });
});

test.describe('Failure drills', () => {
  test('an armed Patients load failure hits Patients, and retry recovers', async ({ page }) => {
    await page.goto('/admin/data');
    await page.getByLabel('Page to fail').selectOption('customers');
    await page.getByRole('button', { name: 'Fail the next Patients load' }).click();
    await navTo(page, 'Work', 'Today');
    await expect(page.getByRole('list', { name: 'Work queue' })).toBeVisible();
    await page.getByRole('navigation', { name: 'Work sections' }).getByRole('link', { name: 'Patients' }).click();
    await expect(page.getByRole('alert').filter({ hasText: "Couldn't load patients" })).toBeVisible();
    await expect(page.getByText(/patients on file/)).toHaveCount(0);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('list', { name: 'Patients' })).toBeVisible();
    await expect(page.getByText('6 patients on file.')).toBeVisible();
  });
});

test.describe('Mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("Today's schedule link stays clear of the floating Sixth button", async ({ page }) => {
    await page.goto('/today');
    await page.getByRole('link', { name: 'Open schedule' }).click();
    await expect(page).toHaveURL(/\/schedule$/);
  });
});

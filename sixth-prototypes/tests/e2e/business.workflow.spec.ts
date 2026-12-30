import { expect, test } from '@playwright/test';
import { todayAt } from './business.helpers';

test.describe('WFD inquiry to follow-up', () => {
  test('review → associate → follow-up → Today → complete → record', async ({ page }) => {
    await page.goto('/today');
    const inquiries = page.getByRole('region', { name: 'New inquiries' }).or(page.locator('section', { has: page.getByRole('heading', { name: 'New inquiries' }) }));
    await inquiries.getByRole('link', { name: /J\. Rivera/ }).click();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('J. Rivera');
    const matches = page.getByRole('list', { name: 'Possible matches' });
    await expect(matches).toContainText('Jordan Rivera');
    await expect(matches).toContainText('Likely the same person');
    await expect(matches).toContainText('Phone matches exactly');
    // A strong match gates "create new" until the reviewer says it's someone else.
    await expect(page.getByRole('button', { name: 'Create new patient' })).toBeDisabled();

    await page.getByRole('button', { name: 'Link to Jordan' }).click();
    await expect(page.getByText('Associated with')).toBeVisible();
    await expect(page.getByText('not merged')).toBeVisible();

    await page.getByRole('button', { name: 'Create follow-up' }).click();
    const dialog = page.getByRole('dialog', { name: 'New follow-up' });
    await expect(dialog.getByLabel('Follow-up')).toHaveValue('Follow up with Jordan Rivera: asked to move next visit');
    await dialog.getByLabel('Due').fill(todayAt(23, 30));
    await dialog.getByRole('button', { name: 'Create follow-up' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(/Shows in/)).toBeVisible();

    await page.getByRole('link', { name: 'Today' }).first().click();
    const queue = page.getByRole('list', { name: 'Work queue' });
    const box = queue.getByRole('checkbox', { name: 'Mark "Follow up with Jordan Rivera: asked to move next visit" done' });
    await expect(box).toBeVisible();
    await box.click();
    await expect(queue.getByRole('checkbox', { name: 'Mark "Follow up with Jordan Rivera: asked to move next visit" not done' })).toBeChecked();

    await page.goto('/customers/cus_jordan');
    await expect(page.getByRole('region', { name: 'Linked inquiries' })).toContainText('Asked to move next visit');
    const history = page.getByRole('list', { name: 'Jordan Rivera history' });
    await expect(history).toContainText('Completed "Follow up with Jordan Rivera: asked to move next visit"');
    await expect(history).toContainText('Associated the phone inquiry');
    await page.getByRole('tab', { name: /Follow-ups/ }).click();
    await expect(page.getByRole('checkbox', { name: /Follow up with Jordan Rivera: asked to move next visit/ })).toBeChecked();
  });

  test('new person from an unmatched inquiry, with an appointment request that stays Requested', async ({ page }) => {
    await page.goto('/inquiries/inq_taylor');
    await expect(page.getByText('No one on file matches')).toBeVisible();
    await page.getByRole('button', { name: 'Create new patient' }).click();
    await expect(page.getByText('New record created for')).toBeVisible();

    await page.getByRole('button', { name: 'Request appointment' }).click();
    const form = page.getByRole('dialog', { name: 'Request appointment' });
    await expect(form.getByLabel(/^Patient/)).toHaveValue(/cus_/);
    await form.getByRole('button', { name: 'Review request' }).click();
    const confirm = page.getByRole('alertdialog', { name: 'Send this request?' });
    await expect(confirm).toContainText('No message is sent');
    await confirm.getByRole('button', { name: 'Send request' }).click();
    await expect(form).toBeHidden();

    await page.getByRole('link', { name: 'Taylor Brooks' }).click();
    await page.getByRole('tab', { name: /Visits/ }).click();
    await expect(page.getByRole('region', { name: 'Visits' }).or(page.locator('section[aria-label="Visits"]'))).toContainText('Requested, not booked');
  });

  test('unlinking an association restores the inquiry for review', async ({ page }) => {
    await page.goto('/inquiries/inq_jrivera');
    await page.getByRole('button', { name: 'Link to Jordan' }).click();
    await page.getByRole('button', { name: 'Unlink' }).click();
    await expect(page.getByRole('list', { name: 'Possible matches' })).toBeVisible();
    await page.goto('/customers/cus_jordan');
    await expect(page.getByRole('region', { name: 'Linked inquiries' })).toHaveCount(0);
  });

  test('closing and reopening an inquiry', async ({ page }) => {
    await page.goto('/inquiries/inq_casey');
    await page.getByRole('button', { name: 'Close inquiry' }).click();
    const d = page.getByRole('dialog', { name: 'Close this inquiry?' });
    await d.getByLabel('Reason').selectOption('Not a patient inquiry');
    await d.getByRole('button', { name: 'Close inquiry' }).click();
    await expect(page.getByText('Closed: Not a patient inquiry')).toBeVisible();
    await page.getByRole('button', { name: 'Reopen' }).click();
    await expect(page.getByRole('heading', { name: /Who is this/ })).toBeVisible();
  });
});

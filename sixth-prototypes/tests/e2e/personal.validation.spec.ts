import { expect, test } from '@playwright/test';
import { STATE_KEY, actAs, ask, demo, sixth } from './personal.helpers';

const state = (page: import('@playwright/test').Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), STATE_KEY);

test.describe('Household boundaries and transparency (validation follow-up)', () => {
  test("Sam's journal entry lands in his own Journal after a visible new-Hub proposal", async ({ page }) => {
    await demo(page);
    await actAs(page, /Sam Thompson/);
    await page.goto('/today');
    const panel = await ask(page, 'Journal: worried about the new job');
    await expect(panel).toContainText('New Hub: Journal · just you — created only if you apply.');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Private entry added to your Journal' })).toBeVisible();
    const s = await state(page);
    const entry = s.records.find((r: { title: string }) => r.title === 'Worried about the new job');
    expect(s.hubs.find((h: { id: string }) => h.id === entry.hubId).ownerId).toBe('mem_sam');
    expect(entry.hubId).not.toBe('hub_journal');
  });

  test('a fresh solo account imports the newsletter with only its own member', async ({ page }) => {
    await page.goto('/welcome');
    await page.getByLabel('Your name').fill('Priya Shah');
    await page.getByLabel('Email').fill('priya@example.test');
    await page.getByRole('button', { name: 'Create account and start' }).click();
    await page.getByRole('button', { name: 'Stay on top of school dates' }).click();
    await page.getByRole('button', { name: 'Propose my Hubs' }).click();
    await page.getByRole('button', { name: /^Approve \d Hubs?$/ }).click();
    await page.getByRole('button', { name: 'Skip' }).click();
    await page.getByRole('button', { name: 'Skip' }).click();
    await page.getByRole('button', { name: 'Create my Today' }).click();
    await page.goto('/import');
    await page.getByRole('button', { name: 'Read with Sixth' }).click();
    const proposal = sixth(page).getByRole('article', { name: /^Proposal/ });
    await expect(proposal).toBeVisible();
    await expect(proposal).not.toContainText('Leo');
    await expect(proposal).not.toContainText('Maya');
    await expect(proposal).not.toContainText('Sam');
    await expect(proposal.getByRole('combobox').first()).toContainText('Priya');
  });

  test('brand kits are per person; the child cannot save one, reset the prototype, or edit adult records without approval', async ({ page }) => {
    await demo(page, '/brand');
    await page.getByRole('radio', { name: /Sage/ }).click();
    await page.getByRole('button', { name: 'Save brand kit' }).click();
    await actAs(page, /Sam Thompson/);
    await page.goto('/brand');
    await expect(page.getByRole('radio', { name: /Sixth default/ })).toHaveAttribute('aria-checked', 'true');

    await actAs(page, /Leo Thompson/);
    await expect(page.getByRole('button', { name: 'Start over from onboarding' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Load the demo household' })).toHaveCount(0);
    await expect(page.getByRole('switch', { name: 'Sixth outage' })).toHaveCount(0);
    await page.goto('/brand');
    await page.getByRole('radio', { name: /Clay/ }).click();
    await expect(page.getByRole('button', { name: 'Save brand kit' })).toBeDisabled();
    await expect(page.getByRole('note').filter({ hasText: 'Saving a brand kit' })).toBeVisible();

    await page.goto('/hubs/hub_household');
    await page.getByRole('radio', { name: 'List' }).click();
    await page.getByRole('button', { name: /Dentist — Leo/ }).click();
    const editor = page.getByRole('dialog', { name: 'Edit' });
    await editor.getByLabel(/^Title/).fill('Dentist cancelled');
    await editor.getByRole('button', { name: 'Ask an adult to approve' }).click();
    await expect(page.getByRole('button', { name: /Dentist — Leo/ })).toContainText('Change waiting for approval');

    await actAs(page, /Maya Thompson/);
    await page.goto('/today');
    const ok = page.getByRole('region', { name: 'Needs your OK' }).or(page.locator('section[aria-labelledby="approve-h"]'));
    await expect(ok).toContainText('Leo wants to change this: rename to “Dentist cancelled”');
    await ok.getByRole('button', { name: 'Approve' }).click();
    expect((await state(page)).records.find((r: { id: string }) => r.id === 'rec_4').title).toBe('Dentist cancelled');
  });

  test('onboarding Hub edits survive a reload', async ({ page }) => {
    await page.goto('/welcome');
    await page.getByLabel('Your name').fill('Ana');
    await page.getByLabel('Email').fill('ana@example.test');
    await page.getByRole('button', { name: 'Create account and start' }).click();
    await page.getByRole('button', { name: 'Stay on top of school dates' }).click();
    await page.getByRole('button', { name: 'Propose my Hubs' }).click();
    await page.getByLabel('Name for the school Hub').fill('Ana’s school');
    await page.reload();
    await expect(page.getByLabel('Name for the school Hub')).toHaveValue('Ana’s school');
  });

  test('a repeated renewal reminder says it already exists and charges nothing', async ({ page }) => {
    await demo(page);
    let panel = await ask(page, 'Remind me 3 days before Gym renews');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'reminded 3 days before' })).toBeVisible();
    const rows = (await state(page)).plan.usage.length;
    panel = await ask(page, 'Remind me 3 days before Gym renews');
    await expect(panel).toContainText('You already have a reminder');
    await expect(panel.getByRole('button', { name: 'Already set' })).toBeDisabled();
    await expect(panel).toContainText('No charge');
    expect((await state(page)).plan.usage.length).toBe(rows);
  });

  test("removing a household Hub asks first and keeps other members' records", async ({ page }) => {
    await demo(page, '/hubs/hub_household');
    await page.getByRole('button', { name: 'Hub settings' }).click();
    await page.getByRole('dialog', { name: 'Hub settings' }).getByRole('button', { name: 'Remove Hub' }).click();
    await expect(page.getByRole('alertdialog')).toContainText('Records other members added are not deleted');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Remove from my Hubs' }).click();
    const s = await state(page);
    const hub = s.hubs.find((h: { id: string }) => h.id === 'hub_household');
    expect(hub.ownerId).toBe('mem_sam');
    expect(s.records.filter((r: { hubId: string; ownerId: string }) => r.hubId === 'hub_household' && r.ownerId === 'mem_sam').length).toBe(3);
    expect(s.records.filter((r: { hubId: string; ownerId: string }) => r.hubId === 'hub_household' && r.ownerId === 'mem_maya').length).toBe(0);
  });

  test('the usage meter and usage history agree after Sixth actions', async ({ page }) => {
    await demo(page);
    for (const t of ['Spent $14 on lunch', 'Journal: a calm day', 'Remind me to call the plumber tomorrow at 6pm']) {
      const panel = await ask(page, t);
      await panel.getByRole('button', { name: 'Apply' }).click();
      await expect(panel.getByRole('status').first()).toBeVisible();
    }
    await page.goto('/plan');
    const figure = await page.getByTestId('usage-figure').textContent();
    const total = await page.getByTestId('history-total').textContent();
    expect(figure).toMatch(new RegExp(`^${total} / 200 units$`));
    expect(total).toBe('29');
  });

  test('collections tick off and files attach in simulated storage', async ({ page }) => {
    await demo(page, '/hubs/hub_household');
    await page.getByRole('radio', { name: 'List' }).click();
    await page.getByRole('button', { name: /Weekend packing list/ }).click();
    const editor = page.getByRole('dialog', { name: 'Edit' });
    await editor.getByLabel('New item').fill('Beach towels');
    await editor.getByRole('button', { name: 'Add', exact: true }).click();
    await editor.getByRole('checkbox', { name: 'Snacks for the drive' }).check();
    await expect(editor).toContainText('Stored in this browser only (simulated storage)');
    await editor.getByLabel('Attach files').setInputFiles({ name: 'packing-notes.txt', mimeType: 'text/plain', buffer: Buffer.from('synthetic') });
    await expect(editor).toContainText('packing-notes.txt');
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('button', { name: /Weekend packing list/ })).toContainText('2 of 4 ticked');
    await expect(page.getByRole('button', { name: /Weekend packing list/ })).toContainText('1 file');
  });
});

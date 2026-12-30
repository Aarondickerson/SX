import { expect, test, type Page } from '@playwright/test';
import { STATE_KEY, actAs, ask, demo } from './personal.helpers';

const state = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), STATE_KEY);

/** Fills local storage outside the app's namespace until the browser refuses more (test fixture only). */
async function fillStorage(page: Page) {
  await page.evaluate(() => {
    let n = 0;
    for (const size of [1 << 20, 1 << 16, 1 << 12, 1 << 8, 16, 1]) {
      const chunk = 'x'.repeat(size);
      try {
        for (;;) localStorage.setItem(`px-test-fill-${n++}`, chunk);
      } catch {
        /* this size no longer fits; try a smaller one */
      }
    }
  });
}

const freeStorage = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('px-test-fill-')).forEach((k) => localStorage.removeItem(k)));

test.describe('Recheck fixes (N1, N3, N4, m9, m10)', () => {
  test('a save that storage refuses shows an error, keeps the draft, and works once there is room', async ({ page }) => {
    await demo(page, '/hubs/hub_household');
    await page.getByRole('radio', { name: 'List' }).click();
    await page.getByRole('button', { name: /Dentist — Leo/ }).click();
    const editor = page.getByRole('dialog', { name: 'Edit' });
    await editor.getByLabel(/^Title/).fill('Dentist — Leo, moved to the afternoon after school pickup');
    await fillStorage(page);
    await editor.getByRole('button', { name: 'Save' }).click();

    await expect(editor.getByText(/storage for the prototype is full/)).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: /storage for the prototype is full/ }).first()).toBeVisible();
    await expect(page.getByText(/^Saved: /)).toHaveCount(0);
    expect((await state(page)).records.find((r: { id: string }) => r.id === 'rec_4').title).toBe('Dentist — Leo');

    await freeStorage(page);
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect(editor).toBeHidden();
    await expect(page.getByText('Saved: Dentist — Leo, moved to the afternoon after school pickup').first()).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: /storage for the prototype is full/ })).toHaveCount(0);
    await page.reload();
    expect((await state(page)).records.find((r: { id: string }) => r.id === 'rec_4').title).toBe('Dentist — Leo, moved to the afternoon after school pickup');
  });

  test('"Log a 5 mile run" records a run and leaves Money alone', async ({ page }) => {
    await demo(page);
    const expenses = (await state(page)).records.filter((r: { type: string }) => r.type === 'expense').length;
    const panel = await ask(page, 'Log a 5 mile run');
    await expect(panel).toContainText('Log a workout');
    await expect(panel).toContainText('Money doesn’t change');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Logged 5 mile run' })).toBeVisible();
    const s = await state(page);
    expect(s.records.filter((r: { type: string }) => r.type === 'expense')).toHaveLength(expenses);
    expect(s.records.find((r: { title: string }) => r.title === '5 mile run')).toMatchObject({ type: 'event', done: true, hubId: 'hub_running' });
  });

  test("the simulated child's Sixth request in the shared Household waits for an adult", async ({ page }) => {
    await demo(page);
    await actAs(page, /Leo Thompson/);
    await page.goto('/today');
    const panel = await ask(page, 'Remind me to feed the fish tomorrow at 5pm');
    await expect(panel).toContainText('An adult in the household approves it before it’s added');
    await panel.getByRole('button', { name: 'Apply' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Sent to an adult to approve: Feed the fish' })).toBeVisible();
    expect((await state(page)).records.find((r: { title: string }) => r.title === 'Feed the fish')).toMatchObject({ pendingApproval: true, ownerId: 'mem_leo' });

    await actAs(page, /Maya Thompson/);
    await page.goto('/today');
    const ok = page.getByRole('region', { name: 'Needs your OK' }).or(page.locator('section', { has: page.getByRole('heading', { name: 'Needs your OK' }) }));
    await expect(ok.first()).toContainText('Feed the fish');
    await ok.first().getByRole('button', { name: 'Approve' }).first().click();
    expect((await state(page)).records.find((r: { title: string }) => r.title === 'Feed the fish').pendingApproval).toBe(false);
  });

  test('a hex colour without "#" is completed, and unsaved brand edits survive leaving the page', async ({ page }) => {
    await demo(page, '/brand');
    const primary = page.getByRole('textbox', { name: 'Primary', exact: true });
    await primary.fill('c54619');
    await expect(primary).toHaveValue('#C54619');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Today' }).click();
    await expect(page).toHaveURL(/\/today$/);
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Brand kit/ }).click();
    await expect(page.getByRole('textbox', { name: 'Primary', exact: true })).toHaveValue('#C54619');
    await expect(page.getByRole('status').filter({ hasText: 'You have unsaved changes from earlier' })).toBeVisible();
    await page.getByRole('button', { name: 'Discard changes' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'You have unsaved changes from earlier' })).toHaveCount(0);
  });
});

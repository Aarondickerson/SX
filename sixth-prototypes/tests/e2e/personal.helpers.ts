import { expect, type Page } from '@playwright/test';

export const STATE_KEY = 'sixth.px.personal.v2.state';

/** Fresh browser context → welcome screen → the synthetic demo household. */
export async function demo(page: Page, path = '/today') {
  await page.goto('/welcome');
  await page.getByRole('button', { name: /Explore the demo household/ }).click();
  await expect(page).toHaveURL(/\/today$/);
  if (path !== '/today') await page.goto(path);
}

export const sixth = (page: Page) => page.getByTestId('sixth-panel');

/** Types a request into the Sixth panel (opening it if needed) and waits for the proposal or failure. */
export async function ask(page: Page, text: string) {
  if (!(await sixth(page).isVisible())) await page.getByRole('button', { name: 'Open Sixth' }).click();
  const panel = sixth(page);
  await panel.getByLabel('What should Sixth set up?').fill(text);
  await panel.getByRole('button', { name: 'Prepare' }).click();
  await expect(panel.getByRole('article', { name: /^Proposal/ }).or(panel.getByRole('alert'))).toBeVisible();
  return panel;
}

/** Patches persisted prototype state (test fixture only), then reloads. */
export async function patchState(page: Page, fn: string) {
  await page.evaluate(
    ([key, body]) => {
      const s = JSON.parse(localStorage.getItem(key) ?? '{}');
      // eslint-disable-next-line no-new-func
      const next = new Function('s', body)(s);
      localStorage.setItem(key, JSON.stringify(next));
    },
    [STATE_KEY, fn],
  );
  await page.reload();
}

export async function actAs(page: Page, name: RegExp) {
  await page.goto('/settings');
  const select = page.getByLabel('Household member');
  const value = await select.locator('option', { hasText: name }).getAttribute('value');
  await select.selectOption(value!);
}

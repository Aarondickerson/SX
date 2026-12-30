import { expect, type Page } from '@playwright/test';

/** `YYYY-MM-DDTHH:mm` for a datetime-local input, today at the given time. */
export function todayAt(h: number, m = 0): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(h)}:${p(m)}`;
}

export const dock = (page: Page) => page.getByRole('complementary', { name: 'Sixth' });

export async function askSixth(page: Page, text: string) {
  const d = dock(page);
  await d.getByLabel('What should Sixth prepare?').fill(text);
  await d.getByRole('button', { name: 'Prepare' }).click();
}

export async function asRole(page: Page, key: string) {
  await page.getByLabel('Viewing as role').selectOption(key);
}

/** Client-side navigation keeps in-memory simulation state (outage, PMS, armed faults). */
export async function navTo(page: Page, section: string, label: string) {
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: section }).click();
  await page.getByRole('navigation', { name: `${section} sections` }).getByRole('link', { name: label }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

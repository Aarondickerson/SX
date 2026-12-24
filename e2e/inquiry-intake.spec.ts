import { test, expect, type Page } from '@playwright/test';

/**
 * Inquiry-intake + pipeline vertical (change: inquiry-intake-transaction).
 *
 * Part 1 (runs in CI): a MOCK-path smoke that drives the real UI flow
 * (login -> MFA -> New inquiry -> record) against the default localStorage
 * backend. No backend/creds required; guards the intake form + navigation.
 *
 * Part 2 (two-tenant isolation): runs only when a synthetic Supabase project
 * and two tenant users are provisioned via env (VITE_DATA_BACKEND=supabase +
 * E2E_TENANT_* + VITE_SUPABASE_URL/ANON_KEY). It proves tenant B never sees a
 * contact created by tenant A, through the real RLS-backed adapter. When those
 * vars are absent it is SKIPPED (reported as NOT RUN), never failed — we do not
 * connect to a live project from CI.
 */

async function mockLogin(page: Page) {
  await page.goto('/login');
  // Credentials are prefilled for the demo; just advance.
  await page.getByRole('button', { name: 'Continue' }).click();
  // Two-step verification — any 6 digits satisfy the demo MFA.
  await page.getByLabel('Verification code').fill('123456');
  await page.getByRole('button', { name: /Verify/ }).click();
  await expect(page).not.toHaveURL(/\/login$/);
  // Multi-location users must pick a location before the app shell renders.
  await page.waitForURL(/\/select-location|\/home/);
  if (/\/select-location/.test(page.url())) {
    await page.getByRole('heading', { name: 'Choose a location' }).waitFor();
    await page.getByRole('button').first().click();
    await page.waitForURL(/\/home/);
  }
}

test.describe('mock-path intake smoke', () => {
  test('creates an inquiry through the UI and lands on the record', async ({ page }) => {
    await mockLogin(page);

    await page.goto('/patients');
    // dispatchEvent fires the React onClick directly — robust against sticky
    // header overlays that intercept synthetic mouse coordinates in headless.
    await page.getByRole('button', { name: 'New inquiry' }).first().dispatchEvent('click');

    const stamp = Date.now().toString().slice(-6);
    const first = 'Casey';
    const last = `Smoke${stamp}`;
    await expect(page.getByRole('heading', { name: 'New inquiry' })).toBeVisible();
    await page.getByRole('textbox', { name: 'First name' }).fill(first);
    await page.getByRole('textbox', { name: 'Last name' }).fill(last);
    await page.getByRole('textbox', { name: 'Phone' }).fill('555-01' + stamp.slice(-2));

    await page.getByRole('button', { name: /Create inquiry/ }).dispatchEvent('click');

    // Intake navigates to the new contact's record.
    await expect(page).toHaveURL(/\/patients\/[^/]+$/);
    await expect(page.getByText(last)).toBeVisible();
  });

  test('identification is advisory: a strong match gates save until reviewed, and nothing is linked', async ({ page }) => {
    await mockLogin(page);
    await page.goto('/patients');
    await page.getByRole('button', { name: 'New inquiry' }).first().dispatchEvent('click');

    await page.getByRole('textbox', { name: 'First name' }).fill('Jamie');
    await page.getByRole('textbox', { name: 'Last name' }).fill('Lee');
    await page.getByRole('textbox', { name: 'Phone' }).fill('555-204-1180');

    const match = page.getByRole('listitem', { name: 'Possible match: Jamie Lee' });
    await expect(match).toContainText('Likely same person');
    await expect(match).toContainText('Phone exact');
    await expect(page.getByText(/Advisory only — nothing is linked or merged/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Merge/ })).toHaveCount(0);
    await expect(match.getByRole('button', { name: 'Link to this person' })).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: 'Create inquiry' })).toBeDisabled();

    await match.getByRole('button', { name: 'Not this person' }).click();
    await expect(page.getByRole('button', { name: 'Create inquiry' })).toBeEnabled();
  });

  test('association links the inquiry to the person, shows the badge, and unlinking removes it', async ({ page }) => {
    await mockLogin(page);
    await page.goto('/patients');
    await page.getByRole('button', { name: 'New inquiry' }).first().dispatchEvent('click');

    await page.getByRole('textbox', { name: 'First name' }).fill('Jamie');
    await page.getByRole('textbox', { name: 'Last name' }).fill('Lee');
    await page.getByRole('textbox', { name: 'Phone' }).fill('555-204-1180');

    const match = page.getByRole('listitem', { name: 'Possible match: Jamie Lee' });
    await match.getByRole('button', { name: 'Link to this person' }).click();
    await expect(page.getByText(/Both records are kept — this is not a merge/)).toBeVisible();
    await page.getByRole('button', { name: 'Create inquiry and link' }).click();

    // Lands on the existing person's record, which now carries the badge.
    await expect(page).toHaveURL(/\/patients\/c_jamie$/);
    const badge = page.getByRole('group', { name: 'Association' });
    await expect(badge).toContainText(/Linked to inquiry from/);
    await expect(badge).toContainText('associated, not merged');
    await expect(page.getByRole('heading', { name: 'Jamie Lee' })).toBeVisible();

    await badge.getByRole('button', { name: /^Unlink/ }).click();
    await expect(page.getByRole('group', { name: 'Association' })).toHaveCount(0);
    await expect(page.getByText('Link removed · both records kept')).toBeVisible();
  });
});

// ── Two-tenant isolation (Supabase path) ─────────────────────────────────────
const SUPA = process.env.VITE_DATA_BACKEND === 'supabase';
const tenantA = { email: process.env.E2E_TENANT_A_EMAIL, password: process.env.E2E_TENANT_A_PASSWORD };
const tenantB = { email: process.env.E2E_TENANT_B_EMAIL, password: process.env.E2E_TENANT_B_PASSWORD };
const haveTenants = Boolean(tenantA.email && tenantA.password && tenantB.email && tenantB.password);

async function supaLogin(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /Continue|Signing in/ }).click();
  await page.waitForURL(/\/select-location|\/home/);
}

test.describe('two-tenant isolation (supabase)', () => {
  test.skip(
    !(SUPA && haveTenants),
    'NOT RUN: requires VITE_DATA_BACKEND=supabase + a synthetic Supabase project and two tenant E2E users (E2E_TENANT_A/B_*). We never connect CI to a live project.',
  );

  test('a contact created by tenant A is invisible to tenant B', async ({ browser }) => {
    const stamp = Date.now().toString().slice(-6);
    const last = `Isolation${stamp}`;

    // Tenant A creates an inquiry.
    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    await supaLogin(pageA, tenantA.email!, tenantA.password!);
    await pageA.goto('/patients');
    await pageA.getByRole('button', { name: 'New inquiry' }).first().dispatchEvent('click');
    await pageA.getByRole('textbox', { name: 'First name' }).fill('Alex');
    await pageA.getByRole('textbox', { name: 'Last name' }).fill(last);
    await pageA.getByRole('textbox', { name: 'Phone' }).fill('555-02' + stamp.slice(-2));
    await pageA.getByRole('button', { name: /Create inquiry/ }).dispatchEvent('click');
    await expect(pageA.getByText(last)).toBeVisible();
    await ctxA.close();

    // Tenant B (separate session) must not see it.
    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await supaLogin(pageB, tenantB.email!, tenantB.password!);
    await pageB.goto('/patients');
    await expect(pageB.getByText(last)).toHaveCount(0);
    await ctxB.close();
  });
});

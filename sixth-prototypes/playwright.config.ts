import { defineConfig, devices } from '@playwright/test';

/**
 * Boots the prototype dev servers and the Design Lab. Projects: business and
 * personal (tests/e2e, `npm run test:e2e`), layout (tests/layout, the SX-DS-01
 * matrix, `npm run test:layout`) and lab (tests/lab, `npm run test:lab`). Set PX_PW_CHANNEL=chrome
 * to drive an installed Google Chrome instead of Playwright's bundled Chromium.
 */
const channel = process.env.PX_PW_CHANNEL || undefined;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: { trace: 'retain-on-failure', channel },
  projects: [
    {
      name: 'business',
      testMatch: /business\..*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], channel, baseURL: 'http://localhost:5181' },
    },
    {
      name: 'personal',
      testMatch: /personal\..*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], channel, baseURL: 'http://localhost:5182' },
    },
    {
      name: 'layout',
      testDir: './tests/layout',
      testMatch: /\.layout\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], channel },
    },
    {
      name: 'lab',
      testDir: './tests/lab',
      use: { ...devices['Desktop Chrome'], channel, baseURL: 'http://localhost:5183' },
    },
  ],
  snapshotPathTemplate: '{testDir}/__snapshots__/{arg}{ext}',
  webServer: [
    {
      command: 'npm run dev:business',
      url: 'http://localhost:5181',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run dev:personal',
      url: 'http://localhost:5182',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run dev:lab',
      url: 'http://localhost:5183',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});

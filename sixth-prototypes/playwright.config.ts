import { defineConfig, devices } from '@playwright/test';

/**
 * Boots both prototype dev servers and runs tests/e2e. Set PX_PW_CHANNEL=chrome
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
  ],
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
  ],
});

import { defineConfig, devices } from '@playwright/test'

/** Runs on the production build, as it is what Vercel serves: site and API on one address. */
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  // One file each, and a file that saves matches has a user of its own.
  workers: 4,
  // They share the computer with the database and the app: slow is not wrong.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  use: { baseURL: 'http://localhost:3302', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: { command: 'pnpm start', url: 'http://localhost:3302/api/health', reuseExistingServer: false },
})

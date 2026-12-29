import { defineConfig, devices } from '@playwright/test'

/** Runs on the production build, as it is what Vercel serves: site and API on one address. */
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  // One test at a time, as some files share a user.
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:3302', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: { command: 'pnpm start', url: 'http://localhost:3302/api/health', reuseExistingServer: false },
})

import { defineConfig, devices } from '@playwright/test'

const baseURL = process.env.E2E_BASE_URL || 'http://127.0.0.1:8000'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'storage/playwright-report' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Start the app yourself against a dedicated test database, then run:
  //   E2E_BASE_URL=http://127.0.0.1:8000 npm run test:e2e
  // Playwright intentionally does not boot the Laravel server so it can never
  // touch the developer's normal database.
  //
  // Specs create data (e.g. "E2E Category <timestamp>"). If a run ever touches a
  // shared database, clean it up with: php artisan invenos:purge-e2e-artifacts
})

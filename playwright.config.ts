import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
const baseURL = `http://127.0.0.1:${PORT}`

export default defineConfig({
  testDir: './e2e',
  outputDir: 'test-results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL,
    reducedMotion: 'reduce',
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: baseURL,
    // Always start the server here so the prototype-asset flag below is the
    // environment the whole suite exercises.
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS: 'true',
      NEXT_TELEMETRY_DISABLED: '1',
      // Fixed, non-production signing key for this ephemeral localhost server.
      // INTERNAL_PASSWORD still comes from .env.local and is never weakened.
      COOKIE_SECRET: 'playwright-local-only-cookie-secret-32-plus',
    },
  },
})

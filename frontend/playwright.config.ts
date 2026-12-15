import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

/**
 * E2E tests run in the beacon-playwright compose container against the running dev frontend
 * (see .agents/commands/playwright.md). The container sets PLAYWRIGHT_BASE_URL, so there is no webServer here.
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30 * 1000,
  expect: {
    timeout: 5000,
  },
  // List output for the container logs; the HTML report is written to playwright-report/ but never served.
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL,
    trace: 'retain-on-failure',
    headless: true,
  },
  // Chromium only: Beacon targets Chrome, the one browser that supports the touchscreen consoles it runs on.
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
})

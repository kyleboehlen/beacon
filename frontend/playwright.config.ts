import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

/**
 * E2E tests run in the beacon-playwright compose container against the running dev frontend
 * (see .agents/commands/playwright.md). The container sets PLAYWRIGHT_BASE_URL, so there is no webServer here.
 * Tests in e2e/stories run against Storybook instead, at PLAYWRIGHT_STORYBOOK_URL.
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
  },
  // Chromium only: Beacon targets Chrome, the one browser that supports the touchscreen consoles it runs on.
  projects: [
    // Setup projects save a stage's browser state for later flows (`testing-conventions.md`, Playwright → Patterns).
    {
      name: 'scenario-started',
      testMatch: /scenario-started\.setup\.ts$/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    {
      name: 'chromium',
      testIgnore: 'stories/**',
      dependencies: ['scenario-started'],
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    {
      name: 'storybook',
      testDir: './e2e/stories',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.PLAYWRIGHT_STORYBOOK_URL,
      },
    },
  ],
})

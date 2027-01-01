import path from 'node:path'
import { test, expect } from '@playwright/test'

// The saved browser state of a started scenario. Later flows load `e2e/.auth/scenario-started.json` with
// `test.use({ storageState })` inside their own `describe` (Playwright doesn't let one test file import another).
const scenarioStartedState = path.join(import.meta.dirname, '.auth', 'scenario-started.json')

// Also proves a real Enter press activates a ClippedButton, which jsdom can't show. Starting a scenario stays in the
// browser (the game store persists to localStorage, which `storageState` saves) and sends nothing to the backend.
test('start a scenario with the keyboard', async ({ page }) => {
  await page.goto('/dashboard')
  const newScenarioButton = page.getByRole('button', { name: 'Initiate New Scenario' })

  // Unavailable while B.E.A.C.O.N. starts up, for its first four seconds
  await expect(newScenarioButton).toBeEnabled({ timeout: 10_000 })
  await newScenarioButton.focus()
  await page.keyboard.press('Enter')

  await expect(page.getByRole('button', { name: 'Previous step' })).toBeVisible()
  await page.context().storageState({ path: scenarioStartedState })
})

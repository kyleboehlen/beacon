import path from 'node:path'
import { test, expect } from '@playwright/test'

// Saved by `scenario-started.setup.ts`: a scenario is started and its rules aren't locked
const scenarioStartedState = path.join(import.meta.dirname, '.auth', 'scenario-started.json')

// Tab order and real Enter and Space presses are what jsdom can't show. The vitest specs cover the rest.
test('the unavailable Settings button is reachable, says why and does nothing', async ({ page }) => {
  await page.goto('/dashboard')
  const settings = page.getByRole('button', { name: 'Settings' })

  await page.getByRole('tab', { name: 'Dashboard' }).focus()
  await page.keyboard.press('Tab')

  await expect(settings).toBeFocused()
  await expect(settings).toBeDisabled()
  await expect(settings).toHaveAccessibleDescription('Start a scenario first')

  // `click()` would wait for the button to be enabled
  for (const activate of [
    () => page.keyboard.press('Enter'),
    () => page.keyboard.press('Space'),
    () => settings.dispatchEvent('click'),
  ]) {
    await activate()
    await expect(settings).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByRole('region', { name: 'Settings' })).toBeHidden()
  }
})

test('an unavailable tab is reachable with the arrow keys, says why and does nothing', async ({ page }) => {
  await page.goto('/dashboard')
  const econ = page.getByRole('tab', { name: 'Econ' })
  const dashboardPanel = page.getByRole('tabpanel', { name: 'Dashboard' })

  await page.getByRole('tab', { name: 'Dashboard' }).focus()
  await page.keyboard.press('ArrowRight')

  await expect(econ).toBeFocused()
  await expect(econ).toBeDisabled()
  await expect(econ).toHaveAttribute('aria-selected', 'false')
  await expect(econ).toHaveAccessibleDescription('Start a scenario first')

  // `click()` would wait for the tab to be enabled
  for (const activate of [
    () => page.keyboard.press('Enter'),
    () => page.keyboard.press('Space'),
    () => econ.dispatchEvent('click'),
  ]) {
    await activate()
    await expect(econ).toHaveAttribute('aria-selected', 'false')
    await expect(dashboardPanel).toBeVisible()
  }
})

test.describe('the tab bar in a started scenario', () => {
  test.use({ storageState: scenarioStartedState })

  test('Tab reaches the tab bar while Settings is open, and arrows reach an unavailable tab without opening it', async ({
    page,
  }) => {
    await page.goto('/dashboard')
    const settings = page.getByRole('button', { name: 'Settings' })
    const settingsPanel = page.getByRole('region', { name: 'Settings' })
    const dashboard = page.getByRole('tab', { name: 'Dashboard' })
    const econ = page.getByRole('tab', { name: 'Econ' })

    await settings.click()
    await expect(settingsPanel).toBeVisible()

    // No tab is open now, so the tab stop is the first one
    await page.keyboard.press('Shift+Tab')
    await expect(dashboard).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await expect(econ).toBeFocused()
    await expect(econ).toBeDisabled()
    await expect(econ).toHaveAccessibleDescription('Lock the rules in Settings first')
    await expect(econ).toHaveAttribute('aria-selected', 'false')
    await expect(settingsPanel).toBeVisible()

    // Leaving the bar gives the tab stop back, so coming back lands on the first tab, not on Econ
    await page.keyboard.press('Tab')
    await expect(settings).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(dashboard).toBeFocused()
  })
})

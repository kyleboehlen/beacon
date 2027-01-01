import { test, expect } from '@playwright/test'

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

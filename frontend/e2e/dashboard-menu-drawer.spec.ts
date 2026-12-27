import { test, expect } from '@playwright/test'

// Tab, a real Escape key press and focus moving back are what jsdom can't show; the vitest spec covers the rest.
test('the dashboard menu drawer keeps keyboard focus and gives it back', async ({ page }) => {
  await page.goto('/dashboard')
  const menuButton = page.getByRole('button', { name: 'Menu' })
  await menuButton.click()

  const drawer = page.getByRole('dialog', { name: 'Menu' })
  await expect(drawer).toBeVisible()
  await expect(drawer).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(drawer.getByRole('button', { name: 'Close menu' })).toBeFocused()

  // Tab and Shift+Tab never leave the drawer.
  for (const key of ['Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key)
    expect(await drawer.evaluate((element) => element.contains(document.activeElement))).toBe(true)
  }

  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(menuButton).toBeFocused()
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
})

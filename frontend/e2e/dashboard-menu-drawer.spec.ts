import { test, expect } from '@playwright/test'

test('the dashboard menu drawer keeps keyboard focus and gives it back', async ({ page }) => {
  await page.goto('/dashboard')
  const menuButton = page.getByRole('button', { name: 'Menu' })
  await menuButton.click()

  const drawer = page.getByRole('dialog', { name: 'Menu' })
  await expect(drawer).toBeVisible()
  await expect(drawer).toBeFocused()

  // Tab and Shift+Tab never leave the drawer.
  for (const key of ['Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key)
    expect(await drawer.evaluate((element) => element.contains(document.activeElement))).toBe(true)
  }

  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(menuButton).toBeFocused()
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
})

test('clicking outside the dashboard menu drawer closes it', async ({ page }) => {
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Menu' }).click()

  const drawer = page.getByRole('dialog', { name: 'Menu' })
  await expect(drawer).toBeVisible()
  // The backdrop fills the screen behind the drawer, which takes the right-hand side.
  await page.mouse.click(10, 300)
  await expect(drawer).toBeHidden()
})

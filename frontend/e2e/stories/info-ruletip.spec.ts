import { test, expect } from '@playwright/test'

// Tab order, a real Escape key press and focus moving back are what jsdom can't show; the vitest specs cover the rest.
test('the keyboard reaches the link in an InfoRuletip, and Escape gives focus back', async ({ page }) => {
  await page.goto('/iframe.html?id=shared-inforuletip--several-rules&viewMode=story')
  const firstButton = page.getByRole('button', { name: 'About MS Pipelines' })
  const firstLink = page.getByRole('link', { name: 'Rule reference 13.0' })
  const secondButton = page.getByRole('button', { name: 'About Fighters' })
  await expect(firstButton).toBeVisible()
  await expect(firstLink).toBeHidden()

  await page.keyboard.press('Tab')
  await expect(firstButton).toBeFocused()
  await expect(firstLink).toBeVisible()

  // The link comes before the next control, not at the end of the page.
  await page.keyboard.press('Tab')
  await expect(firstLink).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(secondButton).toBeFocused()
  await expect(firstLink).toBeHidden()

  await page.keyboard.press('Shift+Tab')
  await expect(firstButton).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(firstLink).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(firstLink).toBeHidden()
  await expect(firstButton).toBeFocused()
  await expect(firstButton).toHaveAttribute('aria-expanded', 'false')
})

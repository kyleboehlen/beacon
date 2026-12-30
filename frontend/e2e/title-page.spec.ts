import { test, expect } from '@playwright/test'

test('the title page renders its main heading', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

// jsdom can't show where Tab moves focus. Which keys open the dashboard is covered in `SplashTitles.spec.ts`.
test('Tab reaches the info button without leaving the title page', async ({ page }) => {
  await page.goto('/')
  const continueButton = page.getByRole('button', { name: 'Press any key' })
  const infoButton = page.getByRole('button', { name: 'About B.E.A.C.O.N.' })
  await expect(continueButton).toBeVisible()

  await page.keyboard.press('Tab')
  await expect(continueButton).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(infoButton).toBeFocused()

  await page.keyboard.press('Shift+Tab')
  await expect(continueButton).toBeFocused()
  await expect(page).toHaveURL('/')
})

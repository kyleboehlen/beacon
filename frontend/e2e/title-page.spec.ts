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

// Real focus, Escape and layout, which jsdom can't show. The popup's content is covered in `SplashTitles.spec.ts`.
test.describe('the info tooltip on the title page', () => {
  // Tall enough for the popup to fit below the button. In a short window it opens above instead.
  test.use({ viewport: { width: 1440, height: 900 } })

  test('opens below the info button', async ({ page }) => {
    await page.goto('/')
    const infoButton = page.getByRole('button', { name: 'About B.E.A.C.O.N.' })
    const popupText = page.getByText('digital companion app')

    await infoButton.hover()
    await expect(popupText).toBeVisible()

    const buttonBottom = await infoButton.evaluate(
      (element) => element.getBoundingClientRect().bottom,
    )
    const popupTop = () => popupText.evaluate((element) => element.getBoundingClientRect().top)
    // Polls, because the popup shows a moment before it is moved into place
    await expect.poll(popupTop).toBeGreaterThan(buttonBottom)
    await expect(page.getByRole('link', { name: 'Master Rulebook' })).toBeInViewport({ ratio: 1 })
  })

  test('the keyboard reaches the rulebook link, and Escape gives focus back', async ({ page }) => {
    await page.goto('/')
    const infoButton = page.getByRole('button', { name: 'About B.E.A.C.O.N.' })
    const rulebookLink = page.getByRole('link', { name: 'Master Rulebook' })
    await expect(infoButton).toBeVisible()

    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(infoButton).toBeFocused()
    await expect(rulebookLink).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(rulebookLink).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(rulebookLink).toBeHidden()
    await expect(infoButton).toBeFocused()
    await expect(page).toHaveURL('/')
  })

  test('while only hovered, Escape closes it and another key opens the dashboard', async ({
    page,
  }) => {
    await page.goto('/')
    const infoButton = page.getByRole('button', { name: 'About B.E.A.C.O.N.' })
    const rulebookLink = page.getByRole('link', { name: 'Master Rulebook' })

    await infoButton.hover()
    await expect(rulebookLink).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(rulebookLink).toBeHidden()

    // Hovering again only works if Escape stayed on the title page
    await page.mouse.move(0, 0)
    await infoButton.hover()
    await expect(rulebookLink).toBeVisible()

    await page.keyboard.press('a')
    await expect(page).toHaveURL('/dashboard')
  })

  test('a key pressed after clicking its text stays on the title page', async ({ page }) => {
    await page.goto('/')
    const infoButton = page.getByRole('button', { name: 'About B.E.A.C.O.N.' })
    const popupText = page.getByText('digital companion app')

    await infoButton.click()
    await popupText.click()
    await page.keyboard.press('c')
    await expect(popupText).toBeVisible()

    // A second click only closes it if the key left both the page and the popup alone
    await infoButton.click()
    await expect(popupText).toBeHidden()
    await expect(page).toHaveURL('/')
  })
})

import { test, expect } from '@playwright/test'

test('the title page shows the BEACON heading', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'B.E.A.C.O.N.' })).toBeVisible()
})

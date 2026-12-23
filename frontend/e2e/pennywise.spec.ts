import { expect, test } from '@playwright/test'

test('renders the Pennywise heading', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Pennywise' })).toBeVisible()
})

import { expect, test } from '@playwright/test'

const API_URL = 'http://localhost:5080'
const seedDescriptions = ["Trader Joe's Market", 'Oakwood Apartment Rent']

test.beforeEach(async ({ request }) => {
  const response = await request.get(`${API_URL}/api/expenses`)
  if (!response.ok()) return
  const rows = (await response.json()) as { id: number; description: string }[]
  for (const row of rows) {
    if (!seedDescriptions.includes(row.description)) {
      await request.delete(`${API_URL}/api/expenses/${row.id}`)
    }
  }
})

test('loads the seeded dashboard and updates cards, chart, and table on create, edit, and delete', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Pennywise' })).toBeVisible()
  await expect(page.getByText("Trader Joe's Market")).toBeVisible()
  await expect(page.getByText('Oakwood Apartment Rent')).toBeVisible()

  const summary = page.getByRole('region', { name: 'Monthly budget summary' })
  const chart = page.getByRole('region', { name: 'Expense categories breakdown' })
  await expect(summary.getByText('$1,334.20')).toBeVisible()
  await expect(summary.getByText('2 transactions in December')).toBeVisible()
  await expect(chart.getByText('2 categories')).toBeVisible()

  await page.getByRole('button', { name: 'Add expense' }).click()
  await expect(page.getByRole('heading', { name: 'New expense' })).toBeVisible()
  await page.getByLabel('Description').fill('E2E Coffee')
  await page.getByRole('combobox', { name: 'Category' }).selectOption('Dining')
  await page.getByLabel('Amount ($)').fill('12.34')
  await page.getByRole('button', { name: 'Save entry' }).click()

  await expect(page.getByRole('cell', { name: 'E2E Coffee', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'New expense' })).toBeHidden()
  await expect(summary.getByText('$1,346.54')).toBeVisible()
  await expect(summary.getByText('3 transactions in December')).toBeVisible()
  await expect(chart.getByText('Dining')).toBeVisible()

  await page.getByRole('button', { name: 'Edit E2E Coffee' }).click()
  await expect(page.getByRole('heading', { name: 'Edit expense' })).toBeVisible()
  await page.getByLabel('Description').fill('E2E Coffee Edited')
  await page.getByRole('combobox', { name: 'Category' }).selectOption('Transit')
  await page.getByLabel('Amount ($)').fill('20')
  await page.getByRole('button', { name: 'Save entry' }).click()

  await expect(page.getByRole('cell', { name: 'E2E Coffee Edited', exact: true })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'E2E Coffee', exact: true })).toHaveCount(0)
  await expect(summary.getByText('$1,354.20')).toBeVisible()
  await expect(chart.getByText('Transit')).toBeVisible()

  await page.getByRole('button', { name: 'Delete E2E Coffee Edited' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()

  await expect(page.getByRole('cell', { name: 'E2E Coffee Edited', exact: true })).toHaveCount(0)
  await expect(summary.getByText('$1,334.20')).toBeVisible()
  await expect(summary.getByText('2 transactions in December')).toBeVisible()
  await expect(chart.getByText('Transit')).toHaveCount(0)
})

test('searches, filters, sorts, and clears the ledger without changing the chart', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText("Trader Joe's Market")).toBeVisible()
  const chart = page.getByRole('region', { name: 'Expense categories breakdown' })

  await page.getByLabel('Search expenses').fill('rent')
  await expect(page.getByText('Oakwood Apartment Rent')).toBeVisible()
  await expect(page.getByText("Trader Joe's Market")).toHaveCount(0)
  await expect(chart.getByText('2 categories')).toBeVisible()

  await page.getByRole('button', { name: 'Housing', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Housing', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByLabel('Search expenses').fill('no-such-merchant')
  await expect(page.getByText('No matching expenses')).toBeVisible()
  await expect(
    page.getByText('No transactions match your current category or search query.'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByLabel('Search expenses')).toHaveValue('')
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByText("Trader Joe's Market")).toBeVisible()
  await expect(page.getByText('Oakwood Apartment Rent')).toBeVisible()

  const amountHeader = page.getByRole('columnheader', { name: 'Amount' })
  await amountHeader.getByRole('button', { name: 'Amount' }).click()
  await expect(amountHeader).toHaveAttribute('aria-sort', 'descending')
  const rowsDesc = page.locator('tbody tr')
  await expect(rowsDesc.nth(0)).toContainText('Oakwood Apartment Rent')
  await amountHeader.getByRole('button', { name: 'Amount' }).click()
  await expect(amountHeader).toHaveAttribute('aria-sort', 'ascending')
  await expect(rowsDesc.nth(0)).toContainText("Trader Joe's Market")
})

test('shows loading indicator and keeps Save entry disabled while saving', async ({ page }) => {
  await page.route('**/api/expenses/summary**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 400))
    await route.continue()
  })
  await page.goto('/')
  const loading = page.getByRole('status')
  await expect(loading).toHaveText('Loading...')

  await expect(page.getByText("Trader Joe's Market")).toBeVisible()
  await expect(loading).toHaveCount(0)

  await page.unroute('**/api/expenses/summary**')
  await page.route('**/api/expenses', async (route) => {
    if (route.request().method() === 'POST') {
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
    await route.continue()
  })
  await page.getByRole('button', { name: 'Add expense' }).click()
  await page.getByLabel('Description').fill('Slow Coffee')
  await page.getByLabel('Amount ($)').fill('6.50')
  await page.getByRole('button', { name: 'Save entry' }).click()
  await expect(page.getByRole('button', { name: 'Save entry' })).toBeDisabled()
  await expect(page.getByText('Slow Coffee')).toBeVisible()
})

test('shows an error banner with Retry while keeping the loaded rows and summary', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText("Trader Joe's Market")).toBeVisible()
  const summary = page.getByRole('region', { name: 'Monthly budget summary' })
  await expect(summary.getByText('$1,334.20')).toBeVisible()

  await page.route('**/api/expenses', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': 'http://localhost:5173',
          'Content-Type': 'application/problem+json',
        },
        body: JSON.stringify({ title: 'Server error', detail: 'Could not save expense' }),
      })
      return
    }
    await route.continue()
  })
  await page.getByRole('button', { name: 'Add expense' }).click()
  await page.getByLabel('Description').fill('Failing Coffee')
  await page.getByLabel('Amount ($)').fill('6.50')
  await page.getByRole('button', { name: 'Save entry' }).click()

  const alert = page.getByRole('alert')
  await expect(alert).toContainText('Could not save expense')
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
  await expect(page.getByText("Trader Joe's Market")).toBeVisible()
  await expect(page.getByText('Oakwood Apartment Rent')).toBeVisible()
  await expect(summary.getByText('$1,334.20')).toBeVisible()

  await page.unroute('**/api/expenses')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(alert).toHaveCount(0)
  await expect(summary.getByText('$1,334.20')).toBeVisible()
})

test.describe('below 768px', () => {
  test.use({ viewport: { width: 375, height: 900 } })

  test('PW-07 stacks cards and toolbar while the ledger scrolls horizontally without widening the page', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.getByText("Trader Joe's Market")).toBeVisible()

    const cards = page.locator('section[aria-label="Monthly budget summary"] > article')
    const cardBoxes = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect()
        return { x: rect.x, y: rect.y, width: rect.width }
      }),
    )
    expect(cardBoxes).toHaveLength(3)
    expect(cardBoxes[1].y).toBeGreaterThan(cardBoxes[0].y)
    expect(cardBoxes[2].y).toBeGreaterThan(cardBoxes[1].y)
    expect(Math.abs(cardBoxes[1].x - cardBoxes[0].x)).toBeLessThan(2)
    expect(Math.abs(cardBoxes[2].width - cardBoxes[0].width)).toBeLessThan(2)

    const chips = await page.getByRole('group', { name: 'Filter by category' }).boundingBox()
    const search = await page.getByLabel('Search expenses').boundingBox()
    expect(chips).not.toBeNull()
    expect(search).not.toBeNull()
    expect(search!.y).toBeGreaterThan(chips!.y + chips!.height - 1)

    const scroll = await page.locator('table').evaluate((table) => {
      const wrapper = table.parentElement!
      return {
        scrollWidth: wrapper.scrollWidth,
        clientWidth: wrapper.clientWidth,
        pageScrollWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      }
    })
    expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth)
    expect(scroll.pageScrollWidth).toBeLessThanOrEqual(scroll.viewportWidth)
  })
})

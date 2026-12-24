import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import App from './index'

type Row = {
  id: number
  description: string
  category: string
  date: string
  amount: number
}

const seedRows: Row[] = [
  { id: 1, description: "Trader Joe's Market", category: 'Groceries', date: '2026-12-22', amount: 84.2 },
  { id: 2, description: 'Blue Bottle Coffee', category: 'Dining', date: '2026-12-20', amount: 14.5 },
  { id: 3, description: 'City Electric & Gas', category: 'Utilities', date: '2026-12-18', amount: 112.8 },
  { id: 4, description: 'Oakwood Apartment Rent', category: 'Housing', date: '2026-12-01', amount: 1250 },
]

const categoryColors: Record<string, string> = {
  Housing: '#7B4400',
  Groceries: '#37675A',
  Dining: '#005878',
  Transit: '#857466',
  Utilities: '#C88138',
}

const categories = ['Housing', 'Groceries', 'Dining', 'Transit', 'Utilities'].map((name) => ({
  name,
  color: categoryColors[name],
}))

let rows: Row[] = []

const computeSummary = () => {
  const total = rows.reduce((sum, row) => sum + row.amount, 0)
  const totalsByCategory = new Map<string, number>()
  for (const row of rows) {
    totalsByCategory.set(row.category, (totalsByCategory.get(row.category) ?? 0) + row.amount)
  }
  const categoryRows = [...totalsByCategory.entries()]
    .map(([name, amount]) => ({
      name,
      color: categoryColors[name],
      amount,
      percentage: total > 0 ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name))
  const top = categoryRows[0]
  return {
    month: '2026-12',
    totalSpent: total,
    transactionCount: rows.length,
    budget: 3000,
    remaining: 3000 - total,
    topCategory: top ? { name: top.name, amount: top.amount, percentage: top.percentage } : null,
    categories: categoryRows,
  }
}

const server = setupServer(
  http.get('http://localhost:5080/api/categories', () => HttpResponse.json(categories)),
  http.get('http://localhost:5080/api/expenses/summary', () => HttpResponse.json(computeSummary())),
  http.get('http://localhost:5080/api/expenses', () => HttpResponse.json(rows)),
)

beforeAll(() => server.listen())
beforeEach(() => {
  rows = [...seedRows]
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const renderApp = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
}

const tableDescriptions = () => {
  const table = screen.getByRole('table')
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelectorAll('td')[1]?.textContent?.trim())
}

const chart = () => {
  return screen.getByRole('region', { name: 'Expense categories breakdown' })
}

describe('Search, filter, and sort the ledger', () => {
  it('PW-17 filters table rows by description or category case-insensitively', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    const search = screen.getByLabelText('Search expenses')
    await user.type(search, 'MARKET')
    expect(tableDescriptions()).toEqual(["Trader Joe's Market"])

    await user.clear(search)
    await user.type(search, 'dining')
    expect(tableDescriptions()).toEqual(['Blue Bottle Coffee'])

    await user.clear(search)
    expect(tableDescriptions()).toHaveLength(4)
  })

  it('PW-18 filters the table by an active category chip', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    await user.click(screen.getByRole('button', { name: 'Dining' }))

    expect(screen.getByRole('button', { name: 'Dining' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false')
    expect(tableDescriptions()).toEqual(['Blue Bottle Coffee'])
  })

  it('PW-19 returns to all categories when the All chip is activated', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    await user.click(screen.getByRole('button', { name: 'Utilities' }))
    expect(tableDescriptions()).toEqual(['City Electric & Gas'])

    await user.click(screen.getByRole('button', { name: 'All' }))
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Utilities' })).toHaveAttribute('aria-pressed', 'false')
    expect(tableDescriptions()).toHaveLength(4)
  })

  it('PW-20 sorts by Date or Amount and toggles direction with an indicated active sort', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    expect(tableDescriptions()).toEqual([
      "Trader Joe's Market",
      'Blue Bottle Coffee',
      'City Electric & Gas',
      'Oakwood Apartment Rent',
    ])
    const dateHeader = screen.getByRole('columnheader', { name: 'Date' })
    const amountHeader = screen.getByRole('columnheader', { name: 'Amount' })
    expect(dateHeader).toHaveAttribute('aria-sort', 'descending')
    expect(within(dateHeader).getByText('unfold_more')).toBeInTheDocument()
    expect(amountHeader).toHaveAttribute('aria-sort', 'none')

    await user.click(within(dateHeader).getByRole('button', { name: 'Date' }))
    expect(dateHeader).toHaveAttribute('aria-sort', 'ascending')
    expect(within(dateHeader).getByText('arrow_upward')).toBeInTheDocument()
    expect(tableDescriptions()).toEqual([
      'Oakwood Apartment Rent',
      'City Electric & Gas',
      'Blue Bottle Coffee',
      "Trader Joe's Market",
    ])

    await user.click(within(dateHeader).getByRole('button', { name: 'Date' }))
    expect(dateHeader).toHaveAttribute('aria-sort', 'descending')
    expect(tableDescriptions()[0]).toBe("Trader Joe's Market")

    await user.click(within(amountHeader).getByRole('button', { name: 'Amount' }))
    expect(amountHeader).toHaveAttribute('aria-sort', 'descending')
    expect(dateHeader).toHaveAttribute('aria-sort', 'none')
    expect(tableDescriptions()).toEqual([
      'Oakwood Apartment Rent',
      'City Electric & Gas',
      "Trader Joe's Market",
      'Blue Bottle Coffee',
    ])

    await user.click(within(amountHeader).getByRole('button', { name: 'Amount' }))
    expect(amountHeader).toHaveAttribute('aria-sort', 'ascending')
    expect(tableDescriptions()).toEqual([
      'Blue Bottle Coffee',
      "Trader Joe's Market",
      'City Electric & Gas',
      'Oakwood Apartment Rent',
    ])
  })

  it('PW-21 shows the empty state when no rows match the search and category filter', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    await user.click(screen.getByRole('button', { name: 'Housing' }))
    await user.type(screen.getByLabelText('Search expenses'), 'zzzz-no-match')

    expect(screen.getByText('No matching expenses')).toBeInTheDocument()
    expect(
      screen.getByText('No transactions match your current category or search query.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument()
    expect(tableDescriptions()).toEqual([])
  })

  it('PW-22 Clear filters resets the category to All and empties the search box', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    await user.click(screen.getByRole('button', { name: 'Housing' }))
    await user.type(screen.getByLabelText('Search expenses'), 'zzzz-no-match')
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(screen.queryByText('No matching expenses')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Search expenses')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Housing' })).toHaveAttribute('aria-pressed', 'false')
    expect(tableDescriptions()).toHaveLength(4)
  })

  it('PW-23 keeps the spending by category chart and summary tied to the whole month', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    expect(within(chart()).getByText('4 categories')).toBeInTheDocument()
    expect(within(chart()).getByText('Housing')).toBeInTheDocument()
    expect(within(chart()).getByText('Utilities')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Search expenses'), 'market')
    expect(tableDescriptions()).toEqual(["Trader Joe's Market"])

    expect(within(chart()).getByText('4 categories')).toBeInTheDocument()
    expect(within(chart()).getByText('Housing')).toBeInTheDocument()
    expect(within(chart()).getByText('Utilities')).toBeInTheDocument()
    const summary = screen.getByRole('region', { name: 'Monthly budget summary' })
    expect(within(summary).getByText('4 transactions in December')).toBeInTheDocument()
  })
})

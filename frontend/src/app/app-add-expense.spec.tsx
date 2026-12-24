import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import App from './index'
import { dateKeyLocal } from '../lib/format'

type Row = {
  id: number
  description: string
  category: string
  date: string
  amount: number
}

const seedRows: Row[] = [
  { id: 1, description: "Trader Joe's Market", category: 'Groceries', date: '2026-12-22', amount: 84.2 },
  { id: 2, description: 'Oakwood Apartment Rent', category: 'Housing', date: '2026-12-01', amount: 1250 },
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
let nextId = 3
let postRequests: unknown[] = []
let putRequests: { id: number; body: unknown }[] = []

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
  http.post('http://localhost:5080/api/expenses', async ({ request }) => {
    const body = (await request.json()) as {
      description: string
      category: string
      date: string
      amount: number
    }
    postRequests.push(body)
    const created: Row = { id: nextId++, ...body }
    rows = [created, ...rows]
    return HttpResponse.json(created, { status: 201 })
  }),
  http.put('http://localhost:5080/api/expenses/:id', async ({ params, request }) => {
    const id = Number(params.id)
    const body = (await request.json()) as Omit<Row, 'id'>
    putRequests.push({ id, body })
    const existing = rows.find((row) => row.id === id)
    if (!existing) {
      return HttpResponse.json({ title: 'Expense not found' }, { status: 404 })
    }
    const updated: Row = { id, ...body }
    rows = rows.map((row) => (row.id === id ? updated : row))
    return HttpResponse.json(updated)
  }),
)

beforeAll(() => server.listen())
beforeEach(() => {
  rows = [...seedRows]
  nextId = 3
  postRequests = []
  putRequests = []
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

const openForm = async (user: ReturnType<typeof userEvent.setup>) => {
  await screen.findByText("Trader Joe's Market")
  await user.click(screen.getByRole('button', { name: /Add expense/ }))
  expect(screen.getByRole('heading', { name: 'New expense' })).toBeInTheDocument()
}

describe('Add an expense', () => {
  it('PW-10 reveals the New expense panel with the expected controls and defaults', async () => {
    const user = userEvent.setup()
    renderApp()
    await openForm(user)

    expect(screen.getByLabelText('Description')).toBeInTheDocument()
    const categorySelect = screen.getByLabelText('Category') as HTMLSelectElement
    expect([...categorySelect.options].map((option) => option.value)).toEqual([
      'Groceries',
      'Housing',
      'Dining',
      'Transit',
      'Utilities',
    ])
    const dateInput = screen.getByLabelText('Date') as HTMLInputElement
    expect(dateInput.value).toBe(dateKeyLocal(new Date()))
    expect(screen.getByLabelText('Amount ($)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save entry' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close expense form' })).toBeInTheDocument()
  })

  it('PW-11 submits a valid expense, closes the panel, and refreshes the ledger, cards and chart', async () => {
    const user = userEvent.setup()
    renderApp()
    await openForm(user)

    await user.type(screen.getByLabelText('Description'), 'Blue Bottle Coffee')
    await user.selectOptions(screen.getByLabelText('Category'), 'Dining')
    await user.clear(screen.getByLabelText('Date'))
    await user.type(screen.getByLabelText('Date'), '2026-12-20')
    await user.type(screen.getByLabelText('Amount ($)'), '14.50')
    await user.click(screen.getByRole('button', { name: 'Save entry' }))

    expect(await screen.findByText('Blue Bottle Coffee')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'New expense' })).not.toBeInTheDocument()
    })
    expect(postRequests).toEqual([
      {
        description: 'Blue Bottle Coffee',
        category: 'Dining',
        date: '2026-12-20',
        amount: 14.5,
      },
    ])
    const summary = screen.getByRole('region', { name: 'Monthly budget summary' })
    expect(await within(summary).findByText('$1,348.70')).toBeInTheDocument()
    expect(within(summary).getByText('3 transactions in December')).toBeInTheDocument()
    const newRow = screen.getByText('Blue Bottle Coffee').closest('tr')!
    expect(within(newRow).getByText('Dining')).toBeInTheDocument()
    expect(within(newRow).getByText('Dec 20, 2026')).toBeInTheDocument()
    expect(within(newRow).getByText('$14.50')).toBeInTheDocument()
  })

  it('PW-12 blocks empty, whitespace, and over-120-character descriptions without calling the API', async () => {
    const user = userEvent.setup()
    renderApp()
    await openForm(user)

    await user.type(screen.getByLabelText('Amount ($)'), '12')
    await user.click(screen.getByRole('button', { name: 'Save entry' }))
    expect(await screen.findByText('Description must be 1 to 120 characters')).toBeInTheDocument()
    expect(postRequests).toHaveLength(0)

    await user.type(screen.getByLabelText('Description'), '   ')
    await user.click(screen.getByRole('button', { name: 'Save entry' }))
    expect(await screen.findByText('Description must be 1 to 120 characters')).toBeInTheDocument()
    expect(postRequests).toHaveLength(0)

    await user.clear(screen.getByLabelText('Description'))
    await user.type(screen.getByLabelText('Description'), 'x'.repeat(121))
    await user.click(screen.getByRole('button', { name: 'Save entry' }))
    expect(await screen.findByText('Description must be 1 to 120 characters')).toBeInTheDocument()
    expect(postRequests).toHaveLength(0)
    expect(screen.getByRole('heading', { name: 'New expense' })).toBeInTheDocument()
  })

  it('PW-13 blocks missing, zero, negative, over-limit, and over-precision amounts without calling the API', async () => {
    const user = userEvent.setup()
    renderApp()
    await openForm(user)
    await user.type(screen.getByLabelText('Description'), 'Lunch')

    const message = 'Amount must be between 0.01 and 1,000,000 with at most 2 decimals'
    await user.click(screen.getByRole('button', { name: 'Save entry' }))
    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(postRequests).toHaveLength(0)

    const amountInput = screen.getByLabelText('Amount ($)')
    for (const value of ['0', '-5', '1000000.01', '12.345']) {
      await user.clear(amountInput)
      await user.type(amountInput, value)
      await user.click(screen.getByRole('button', { name: 'Save entry' }))
      expect(await screen.findByText(message)).toBeInTheDocument()
      expect(postRequests).toHaveLength(0)
    }
  })

  it('PW-14 shows a field-level message on the date field when the date is missing', async () => {
    const user = userEvent.setup()
    renderApp()
    await openForm(user)

    await user.type(screen.getByLabelText('Description'), 'Lunch')
    await user.type(screen.getByLabelText('Amount ($)'), '12')
    await user.clear(screen.getByLabelText('Date'))
    await user.click(screen.getByRole('button', { name: 'Save entry' }))

    expect(await screen.findByText('Date must be a valid calendar date')).toBeInTheDocument()
    expect(screen.getByLabelText('Date')).toHaveAttribute('aria-invalid', 'true')
    expect(postRequests).toHaveLength(0)
  })

  it('PW-15 hides the panel on Cancel or close without saving or modifying anything', async () => {
    const user = userEvent.setup()
    renderApp()
    await openForm(user)

    await user.type(screen.getByLabelText('Description'), 'Should not save')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('heading', { name: 'New expense' })).not.toBeInTheDocument()
    expect(postRequests).toHaveLength(0)
    expect(rows).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: /Add expense/ }))
    expect(screen.getByRole('heading', { name: 'New expense' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close expense form' }))
    expect(screen.queryByRole('heading', { name: 'New expense' })).not.toBeInTheDocument()
    expect(postRequests).toHaveLength(0)
    expect(screen.getByText("Trader Joe's Market")).toBeInTheDocument()
    expect(screen.getByText('Oakwood Apartment Rent')).toBeInTheDocument()
  })
})

describe('Edit an expense', () => {
  it('PW-24 opens the Edit expense panel prefilled with the row values and cancels without saving', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    await user.click(screen.getByRole('button', { name: "Edit Trader Joe's Market" }))

    expect(screen.getByRole('heading', { name: 'Edit expense' })).toBeInTheDocument()
    expect(screen.getByLabelText('Description')).toHaveValue("Trader Joe's Market")
    expect(screen.getByLabelText('Category')).toHaveValue('Groceries')
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-22')
    expect((screen.getByLabelText('Amount ($)') as HTMLInputElement).value).toBe('84.20')
    expect(screen.getByRole('button', { name: 'Save entry' })).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Description'))
    await user.type(screen.getByLabelText('Description'), 'Changed without saving')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('heading', { name: 'Edit expense' })).not.toBeInTheDocument()
    expect(putRequests).toHaveLength(0)
    expect(rows.map((row) => row.description)).toEqual([
      "Trader Joe's Market",
      'Oakwood Apartment Rent',
    ])
  })

  it('PW-25 submits a valid edit through PUT and refreshes the row, cards, and chart', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    await user.click(screen.getByRole('button', { name: "Edit Trader Joe's Market" }))
    await user.clear(screen.getByLabelText('Description'))
    await user.type(screen.getByLabelText('Description'), 'Corner Market')
    await user.selectOptions(screen.getByLabelText('Category'), 'Transit')
    await user.clear(screen.getByLabelText('Date'))
    await user.type(screen.getByLabelText('Date'), '2026-12-15')
    await user.clear(screen.getByLabelText('Amount ($)'))
    await user.type(screen.getByLabelText('Amount ($)'), '100')
    await user.click(screen.getByRole('button', { name: 'Save entry' }))

    expect(await screen.findByText('Corner Market')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Edit expense' })).not.toBeInTheDocument()
    })
    expect(putRequests).toEqual([
      {
        id: 1,
        body: {
          description: 'Corner Market',
          category: 'Transit',
          date: '2026-12-15',
          amount: 100,
        },
      },
    ])
    expect(screen.queryByText("Trader Joe's Market")).not.toBeInTheDocument()

    const newRow = screen.getByText('Corner Market').closest('tr')!
    expect(within(newRow).getByText('Transit')).toBeInTheDocument()
    expect(within(newRow).getByText('Dec 15, 2026')).toBeInTheDocument()
    expect(within(newRow).getByText('$100.00')).toBeInTheDocument()

    const summary = screen.getByRole('region', { name: 'Monthly budget summary' })
    expect(await within(summary).findByText('$1,350.00')).toBeInTheDocument()
    expect(within(summary).getByText('45% of $3,000.00 monthly cap')).toBeInTheDocument()

    const chart = screen.getByRole('region', { name: 'Expense categories breakdown' })
    expect(await within(chart).findByText('Transit')).toBeInTheDocument()
    expect(within(chart).queryByText('Groceries')).not.toBeInTheDocument()
    expect(within(chart).getByText('$100.00 (7%)')).toBeInTheDocument()
    expect(within(chart).getByText('2 categories')).toBeInTheDocument()
  })
})

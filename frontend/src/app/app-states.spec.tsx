import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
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
let resolvePost: (() => void) | null = null
let failQueries = false
let summaryGets = 0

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
  http.get('http://localhost:5080/api/expenses/summary', () => {
    summaryGets += 1
    if (failQueries) {
      return HttpResponse.json(
        { status: 503, title: 'Service unavailable', detail: 'Summary service is unavailable' },
        { status: 503 },
      )
    }
    return HttpResponse.json(computeSummary())
  }),
  http.get('http://localhost:5080/api/expenses', () => {
    if (failQueries) {
      return HttpResponse.json(
        { status: 503, title: 'Service unavailable', detail: 'Expense service is unavailable' },
        { status: 503 },
      )
    }
    return HttpResponse.json(rows)
  }),
  http.post('http://localhost:5080/api/expenses', async ({ request }) => {
    const body = (await request.json()) as Omit<Row, 'id'>
    postRequests.push(body)
    if (resolvePost === null) {
      await new Promise<void>((resolve) => {
        resolvePost = resolve
      })
    } else {
      await new Promise<void>((resolve) => setTimeout(resolve, 20))
    }
    const created: Row = { id: nextId++, ...body }
    rows = [created, ...rows]
    return HttpResponse.json(created, { status: 201 })
  }),
)

beforeAll(() => server.listen())
beforeEach(() => {
  rows = [...seedRows]
  nextId = 3
  postRequests = []
  resolvePost = null
  failQueries = false
  summaryGets = 0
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

describe('Loading and error states', () => {
  it('PW-08 shows a loading indicator while requests are in flight and disables Save entry while saving', async () => {
    const user = userEvent.setup()
    renderApp()

    expect(screen.getByRole('status')).toHaveTextContent('Loading...')
    await screen.findByText("Trader Joe's Market")
    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /Add expense/ }))
    await user.type(screen.getByLabelText('Description'), 'Pending Coffee')
    await user.type(screen.getByLabelText('Amount ($)'), '9.75')
    await user.click(screen.getByRole('button', { name: 'Save entry' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save entry' })).toBeDisabled()
    })
    expect(screen.getByRole('status')).toHaveTextContent('Loading...')

    resolvePost!()
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'New expense' })).not.toBeInTheDocument()
    })
    expect(postRequests).toHaveLength(1)
  })

  it('PW-09 shows an error banner with Retry and keeps rows and summary visible when a request fails', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")
    const summary = screen.getByRole('region', { name: 'Monthly budget summary' })
    expect(within(summary).getByText('$1,334.20')).toBeInTheDocument()

    const getsBeforeFailure = summaryGets
    resolvePost = () => {}
    failQueries = true
    await user.click(screen.getByRole('button', { name: /Add expense/ }))
    await user.type(screen.getByLabelText('Description'), 'Pending Coffee')
    await user.type(screen.getByLabelText('Amount ($)'), '9.75')
    await user.click(screen.getByRole('button', { name: 'Save entry' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('service is unavailable')
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(screen.getByText("Trader Joe's Market")).toBeInTheDocument()
    expect(screen.getByText('Oakwood Apartment Rent')).toBeInTheDocument()
    expect(within(summary).getByText('$1,334.20')).toBeInTheDocument()
    expect(within(summary).getByText('2 transactions in December')).toBeInTheDocument()

    const getsAfterFailure = summaryGets
    failQueries = false
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
    expect(summaryGets).toBeGreaterThan(getsAfterFailure)
    expect(summaryGets).toBeGreaterThan(getsBeforeFailure)
    expect(await screen.findByText('Pending Coffee')).toBeInTheDocument()
    expect(await within(summary).findByText('$1,343.95')).toBeInTheDocument()
  })
})

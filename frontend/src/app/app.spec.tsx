import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import App from './index'
import { monthKeyLocal } from '../lib/format'

let summaryMonth: string | null = null
let expensesMonth: string | null = null

const summary = {
  month: '2026-12',
  totalSpent: 1334.2,
  transactionCount: 2,
  budget: 3000,
  remaining: 1665.8,
  topCategory: { name: 'Housing', amount: 1250, percentage: 94 },
  categories: [
    { name: 'Housing', color: '#7B4400', amount: 1250, percentage: 94 },
    { name: 'Groceries', color: '#37675A', amount: 84.2, percentage: 6 },
  ],
}

const expenses = [
  {
    id: 1,
    description: "Trader Joe's Market",
    category: 'Groceries',
    date: '2026-12-22',
    amount: 84.2,
  },
  {
    id: 2,
    description: 'Oakwood Apartment Rent',
    category: 'Housing',
    date: '2026-12-01',
    amount: 1250,
  },
]

const server = setupServer(
  http.get('http://localhost:5080/api/categories', () =>
    HttpResponse.json([
      { name: 'Housing', color: '#7B4400' },
      { name: 'Groceries', color: '#37675A' },
      { name: 'Dining', color: '#005878' },
      { name: 'Transit', color: '#857466' },
      { name: 'Utilities', color: '#C88138' },
    ]),
  ),
  http.get('http://localhost:5080/api/expenses/summary', ({ request }) => {
    summaryMonth = new URL(request.url).searchParams.get('month')
    return HttpResponse.json(summary)
  }),
  http.get('http://localhost:5080/api/expenses', ({ request }) => {
    expensesMonth = new URL(request.url).searchParams.get('month')
    return HttpResponse.json(expenses)
  }),
)

beforeAll(() => server.listen())
afterEach(() => {
  server.resetHandlers()
  summaryMonth = null
  expensesMonth = null
})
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

describe('App', () => {
  it('PW-01 loads the current local month summary and ledger from the API', async () => {
    renderApp()

    expect(await screen.findByText("Trader Joe's Market")).toBeInTheDocument()
    expect(screen.getByText('Oakwood Apartment Rent')).toBeInTheDocument()
    expect(screen.getAllByText('$1,334.20').length).toBeGreaterThan(0)
    expect(screen.getByText('2 transactions in December')).toBeInTheDocument()
    const expectedMonth = monthKeyLocal(new Date())
    expect(summaryMonth).toBe(expectedMonth)
    expect(expensesMonth).toBe(expectedMonth)
  })
})

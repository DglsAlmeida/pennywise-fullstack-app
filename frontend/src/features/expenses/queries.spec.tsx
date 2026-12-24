import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { PropsWithChildren } from 'react'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { queryKeys } from '../../api/query-keys'
import type { ExpenseDto, SummaryDto } from '../../api/types'
import { useExpenses, useSummary } from './queries'

const expenses: ExpenseDto[] = [
  { id: 1, description: "Trader Joe's Market", category: 'Groceries', date: '2026-12-22', amount: 84.2 },
  { id: 2, description: 'Oakwood Apartment Rent', category: 'Housing', date: '2026-12-01', amount: 1250 },
]

const summary: SummaryDto = {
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

let expenseMonth: string | null = null
let summaryMonth: string | null = null

const server = setupServer(
  http.get('http://localhost:5080/api/expenses/summary', ({ request }) => {
    summaryMonth = new URL(request.url).searchParams.get('month')
    return HttpResponse.json(summary)
  }),
  http.get('http://localhost:5080/api/expenses', ({ request }) => {
    expenseMonth = new URL(request.url).searchParams.get('month')
    return HttpResponse.json(expenses)
  }),
)

beforeAll(() => server.listen())
afterEach(() => {
  server.resetHandlers()
  expenseMonth = null
  summaryMonth = null
})
afterAll(() => server.close())

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, wrapper }
}

describe('expense queries', () => {
  it('loads the month expenses and summary into their month-scoped cache keys', async () => {
    const { queryClient, wrapper } = createWrapper()
    const { result } = renderHook(
      () => ({
        expenses: useExpenses('2026-12'),
        summary: useSummary('2026-12'),
      }),
      { wrapper },
    )

    await waitFor(() => expect(result.current.expenses.isSuccess).toBe(true))
    await waitFor(() => expect(result.current.summary.isSuccess).toBe(true))

    expect(result.current.expenses.data).toEqual(expenses)
    expect(result.current.summary.data).toEqual(summary)
    expect(expenseMonth).toBe('2026-12')
    expect(summaryMonth).toBe('2026-12')
    expect(queryClient.getQueryData(queryKeys.expenses.month('2026-12'))).toEqual(expenses)
    expect(queryClient.getQueryData(queryKeys.summary.month('2026-12'))).toEqual(summary)
  })
})

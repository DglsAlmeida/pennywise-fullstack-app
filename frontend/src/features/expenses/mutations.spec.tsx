import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { PropsWithChildren } from 'react'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { queryKeys } from '../../api/query-keys'
import type { ExpenseDto, ExpensePayload } from '../../api/types'
import { useCreateExpense, useDeleteExpense, useUpdateExpense } from './mutations'

const payload: ExpensePayload = {
  description: 'Walk Coffee',
  category: 'Dining',
  date: '2026-12-23',
  amount: 12.34,
}

const saved: ExpenseDto = { id: 7, ...payload }
let postedBody: ExpensePayload | null = null
let updatedPath: string | null = null
let updatedBody: ExpensePayload | null = null
let deletedPath: string | null = null

const server = setupServer(
  http.post('http://localhost:5080/api/expenses', async ({ request }) => {
    postedBody = (await request.json()) as ExpensePayload
    return HttpResponse.json(saved, { status: 201 })
  }),
  http.put('http://localhost:5080/api/expenses/:id', async ({ params, request }) => {
    updatedPath = `/api/expenses/${params.id}`
    updatedBody = (await request.json()) as ExpensePayload
    return HttpResponse.json({ ...saved, id: Number(params.id) })
  }),
  http.delete('http://localhost:5080/api/expenses/:id', ({ params }) => {
    deletedPath = `/api/expenses/${params.id}`
    return new HttpResponse(null, { status: 204 })
  }),
)

beforeAll(() => server.listen())
afterEach(() => {
  server.resetHandlers()
  postedBody = null
  updatedPath = null
  updatedBody = null
  deletedPath = null
})
afterAll(() => server.close())

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, wrapper }
}

const expectMonthInvalidated = (
  invalidateSpy: ReturnType<typeof vi.spyOn>,
  month: string,
) => {
  expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.expenses.month(month) })
  expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.summary.month(month) })
}

describe('expense mutations', () => {
  it('creates an expense and invalidates the month expenses and summary', async () => {
    const { queryClient, wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useCreateExpense('2026-12'), { wrapper })

    await act(async () => {
      await result.current.mutateAsync(payload)
    })

    expect(postedBody).toEqual(payload)
    expectMonthInvalidated(invalidateSpy, '2026-12')
  })

  it('updates an expense by id and invalidates the month expenses and summary', async () => {
    const { queryClient, wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useUpdateExpense('2026-12'), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({ id: 7, ...payload })
    })

    expect(updatedPath).toBe('/api/expenses/7')
    expect(updatedBody).toEqual(payload)
    expectMonthInvalidated(invalidateSpy, '2026-12')
  })

  it('deletes an expense by id and invalidates the month expenses and summary', async () => {
    const { queryClient, wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useDeleteExpense('2026-12'), { wrapper })

    await act(async () => {
      await result.current.mutateAsync(7)
    })

    expect(deletedPath).toBe('/api/expenses/7')
    expectMonthInvalidated(invalidateSpy, '2026-12')
  })
})

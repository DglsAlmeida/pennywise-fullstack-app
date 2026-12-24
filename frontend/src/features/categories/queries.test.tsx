import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { PropsWithChildren } from 'react'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { CategoryDto } from '../../api/types'
import { useCategories } from './queries'

const categories: CategoryDto[] = [
  { name: 'Housing', color: '#7B4400' },
  { name: 'Groceries', color: '#37675A' },
  { name: 'Dining', color: '#005878' },
  { name: 'Transit', color: '#857466' },
  { name: 'Utilities', color: '#C88138' },
]

const server = setupServer(
  http.get('http://localhost:5080/api/categories', () => HttpResponse.json(categories)),
)

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, wrapper }
}

describe('category queries', () => {
  it('loads categories into the shared categories cache key', async () => {
    const { queryClient, wrapper } = createWrapper()
    const { result } = renderHook(() => useCategories(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(categories)
    expect(queryClient.getQueryData(['categories'])).toEqual(categories)
  })
})

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiRequest } from './client'
import type { CategoryDto, ExpenseDto, SummaryDto } from './types'

export type ExpensePayload = {
  description: string
  category: string
  date: string
  amount: number
}

export const queryKeys = {
  categories: ['categories'] as const,
  expenses: (month: string) => ['expenses', month] as const,
  summary: (month: string) => ['summary', month] as const,
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => apiGet<CategoryDto[]>('/api/categories'),
  })
}

export function useExpenses(month: string) {
  return useQuery({
    queryKey: queryKeys.expenses(month),
    queryFn: () => apiGet<ExpenseDto[]>(`/api/expenses?month=${encodeURIComponent(month)}`),
    placeholderData: keepPreviousData,
  })
}

export function useSummary(month: string) {
  return useQuery({
    queryKey: queryKeys.summary(month),
    queryFn: () => apiGet<SummaryDto>(`/api/expenses/summary?month=${encodeURIComponent(month)}`),
    placeholderData: keepPreviousData,
  })
}

function useInvalidateMonth(month: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.expenses(month) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.summary(month) }),
    ])
}

export function useCreateExpense(month: string) {
  const invalidateMonth = useInvalidateMonth(month)
  return useMutation({
    mutationFn: (payload: ExpensePayload) =>
      apiRequest<ExpenseDto>('/api/expenses', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await invalidateMonth()
    },
  })
}

export function useUpdateExpense(month: string) {
  const invalidateMonth = useInvalidateMonth(month)
  return useMutation({
    mutationFn: ({ id, ...payload }: ExpensePayload & { id: number }) =>
      apiRequest<ExpenseDto>(`/api/expenses/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await invalidateMonth()
    },
  })
}

export function useDeleteExpense(month: string) {
  const invalidateMonth = useInvalidateMonth(month)
  return useMutation({
    mutationFn: (id: number) =>
      apiRequest<void>(`/api/expenses/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: async () => {
      await invalidateMonth()
    },
  })
}

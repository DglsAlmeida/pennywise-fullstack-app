import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { CategoryDto, ExpenseDto, SummaryDto } from './types'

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

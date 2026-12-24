import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../api/query-keys'
import { fetchExpenses, fetchSummary } from './api'

export const useExpenses = (month: string) =>
  useQuery({
    queryKey: queryKeys.expenses.month(month),
    queryFn: () => fetchExpenses(month),
    placeholderData: keepPreviousData,
  })

export const useSummary = (month: string) =>
  useQuery({
    queryKey: queryKeys.summary.month(month),
    queryFn: () => fetchSummary(month),
    placeholderData: keepPreviousData,
  })

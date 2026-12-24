import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../api/query-keys'
import type { ExpensePayload } from '../../api/types'
import { createExpense, deleteExpense, updateExpense } from './api'

type UpdateExpenseVariables = ExpensePayload & { id: number }

const useInvalidateMonth = (month: string) => {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.expenses.month(month) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.summary.month(month) }),
    ])
}

export const useCreateExpense = (month: string) => {
  const invalidateMonth = useInvalidateMonth(month)
  return useMutation({
    mutationFn: (payload: ExpensePayload) => createExpense(payload),
    onSuccess: async () => {
      await invalidateMonth()
    },
  })
}

export const useUpdateExpense = (month: string) => {
  const invalidateMonth = useInvalidateMonth(month)
  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateExpenseVariables) => updateExpense(id, payload),
    onSuccess: async () => {
      await invalidateMonth()
    },
  })
}

export const useDeleteExpense = (month: string) => {
  const invalidateMonth = useInvalidateMonth(month)
  return useMutation({
    mutationFn: (id: number) => deleteExpense(id),
    onSuccess: async () => {
      await invalidateMonth()
    },
  })
}

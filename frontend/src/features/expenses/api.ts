import { apiGet, apiRequest } from '../../api/client'
import type { ExpenseDto, ExpensePayload, SummaryDto } from '../../api/types'

export const fetchExpenses = (month: string): Promise<ExpenseDto[]> =>
  apiGet<ExpenseDto[]>(`/api/expenses?month=${encodeURIComponent(month)}`)

export const fetchSummary = (month: string): Promise<SummaryDto> =>
  apiGet<SummaryDto>(`/api/expenses/summary?month=${encodeURIComponent(month)}`)

export const createExpense = (payload: ExpensePayload): Promise<ExpenseDto> =>
  apiRequest<ExpenseDto>('/api/expenses', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const updateExpense = (id: number, payload: ExpensePayload): Promise<ExpenseDto> =>
  apiRequest<ExpenseDto>(`/api/expenses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export const deleteExpense = (id: number): Promise<void> =>
  apiRequest<void>(`/api/expenses/${id}`, {
    method: 'DELETE',
  })

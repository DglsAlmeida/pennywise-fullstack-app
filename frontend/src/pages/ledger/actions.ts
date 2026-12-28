import type { ExpensePayload } from '../../api/types'

export type LedgerActions = {
  createExpense: (payload: ExpensePayload) => Promise<unknown>
  updateExpense: (id: number, payload: ExpensePayload) => Promise<unknown>
  deleteExpense: (id: number) => Promise<unknown>
  reportError: (message: string | null) => void
  reloadMonth: () => void
}

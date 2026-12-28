import { memo } from 'react'
import type { CategoryDto, ExpenseDto, ExpensePayload } from '../../api/types'
import { ExpenseForm } from '../../components/expense-form'
import type { CategoryName } from '../../lib/validation'
import type { LedgerActions } from './actions'

type ExpenseFormSectionProps = {
  month: string
  categories: CategoryDto[]
  expense: ExpenseDto | null
  submitting: boolean
  actions: LedgerActions
  onClose: () => void
}

export const ExpenseFormSection = memo(({
  month,
  categories,
  expense,
  submitting,
  actions,
  onClose,
}: ExpenseFormSectionProps) => {
  const handleSubmit = async (payload: ExpensePayload) => {
    if (expense) {
      await actions.updateExpense(expense.id, payload)
    } else {
      await actions.createExpense(payload)
    }
    onClose()
  }

  return (
    <ExpenseForm
      mode={expense ? 'edit' : 'create'}
      month={month}
      categories={categories}
      initialValue={
        expense
          ? {
              description: expense.description,
              category: expense.category as CategoryName,
              date: expense.date,
              amount: expense.amount.toFixed(2),
            }
          : undefined
      }
      submitting={submitting}
      onSubmit={handleSubmit}
      onCancel={onClose}
      onError={actions.reportError}
      onNotFound={actions.reloadMonth}
    />
  )
})

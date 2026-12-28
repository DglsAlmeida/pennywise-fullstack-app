import { memo, useCallback, useMemo } from 'react'
import { useCategories } from '../../features/categories/queries'
import { useCreateExpense, useUpdateExpense } from '../../features/expenses/mutations'
import type { ExpenseDto, ExpensePayload } from '../../api/types'
import { ExpenseForm } from '../../components/expense-form'
import type { CategoryName } from '../../lib/validation'

type ExpenseFormSectionProps = {
  month: string
  expense: ExpenseDto | null
  onClose: () => void
  onError: (message: string | null) => void
  onReload: () => void
}

export const ExpenseFormSection = memo(({
  month,
  expense,
  onClose,
  onError,
  onReload,
}: ExpenseFormSectionProps) => {
  const categories = useCategories()
  const categoryList = useMemo(() => categories.data ?? [], [categories.data])
  const createExpense = useCreateExpense(month)
  const updateExpense = useUpdateExpense(month)
  const { mutateAsync: createExpenseAsync } = createExpense
  const { mutateAsync: updateExpenseAsync } = updateExpense
  const submitting = createExpense.isPending || updateExpense.isPending

  const handleSubmit = useCallback(
    async (payload: ExpensePayload) => {
      if (expense) {
        await updateExpenseAsync({ id: expense.id, ...payload })
      } else {
        await createExpenseAsync(payload)
      }
      onClose()
    },
    [createExpenseAsync, expense, onClose, updateExpenseAsync],
  )

  return (
    <ExpenseForm
      mode={expense ? 'edit' : 'create'}
      month={month}
      categories={categoryList}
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
      onError={onError}
      onNotFound={onReload}
    />
  )
})

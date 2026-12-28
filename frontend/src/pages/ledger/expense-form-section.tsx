import { memo, useState } from 'react'
import type { CategoryDto, ExpenseDto, ExpensePayload } from '../../api/types'
import { ExpenseForm } from '../../components/expense-form'
import { errorMessage, fieldErrors, isNotFoundError } from '../../lib/errors'
import type { CategoryName, ExpenseFormValues } from '../../lib/validation'
import type { LedgerActions } from './actions'

type ExpenseFormSectionProps = {
  month: string
  categories: CategoryDto[]
  expense: ExpenseDto | null
  submitting: boolean
  actions: LedgerActions
  onClose: () => void
}

const toPayload = (values: ExpenseFormValues): ExpensePayload => ({
  description: values.description.trim(),
  category: values.category,
  date: values.date,
  amount: Number(values.amount),
})

export const ExpenseFormSection = memo(({
  month,
  categories,
  expense,
  submitting,
  actions,
  onClose,
}: ExpenseFormSectionProps) => {
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (values: ExpenseFormValues) => {
    setServerErrors({})
    actions.reportError(null)
    const payload = toPayload(values)
    try {
      if (expense) {
        await actions.updateExpense(expense.id, payload)
      } else {
        await actions.createExpense(payload)
      }
      onClose()
    } catch (error) {
      if (expense && isNotFoundError(error)) {
        onClose()
        actions.reportError(errorMessage(error))
        actions.reloadMonth()
        return
      }
      const errors = fieldErrors(error)
      if (errors) {
        setServerErrors(errors)
        return
      }
      actions.reportError(errorMessage(error))
    }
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
      serverErrors={serverErrors}
      onSubmit={handleSubmit}
      onCancel={onClose}
    />
  )
})

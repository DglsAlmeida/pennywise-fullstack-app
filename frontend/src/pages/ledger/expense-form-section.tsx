import { memo, useState } from 'react'
import { ApiError } from '../../api/client'
import type { CategoryDto, ExpenseDto, ExpensePayload } from '../../api/types'
import { ExpenseForm } from '../../components/expense-form'
import { errorMessage } from '../../lib/errors'
import type { CategoryName, ExpenseFormValues } from '../../lib/validation'

type ExpenseFormSectionProps = {
  month: string
  categories: CategoryDto[]
  expense: ExpenseDto | null
  submitting: boolean
  onCreate: (payload: ExpensePayload) => Promise<unknown>
  onUpdate: (id: number, payload: ExpensePayload) => Promise<unknown>
  onClose: () => void
  onError: (message: string | null) => void
  onNotFound: () => void
}

export const ExpenseFormSection = memo(({
  month,
  categories,
  expense,
  submitting,
  onCreate,
  onUpdate,
  onClose,
  onError,
  onNotFound,
}: ExpenseFormSectionProps) => {
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})

  const applyServerErrors = (error: ApiError) => {
    if (!error.errors) return
    setServerErrors(
      Object.fromEntries(
        Object.entries(error.errors).map(([field, messages]) => [field, messages[0] ?? '']),
      ),
    )
  }

  const handleCreate = async (values: ExpenseFormValues) => {
    setServerErrors({})
    onError(null)
    try {
      await onCreate({
        description: values.description.trim(),
        category: values.category,
        date: values.date,
        amount: Number(values.amount),
      })
      onClose()
    } catch (error) {
      if (error instanceof ApiError && error.errors) {
        applyServerErrors(error)
        return
      }
      onError(errorMessage(error))
    }
  }

  const handleUpdate = async (id: number, values: ExpenseFormValues) => {
    setServerErrors({})
    onError(null)
    try {
      await onUpdate(id, {
        description: values.description.trim(),
        category: values.category,
        date: values.date,
        amount: Number(values.amount),
      })
      onClose()
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        onClose()
        onError(errorMessage(error))
        onNotFound()
        return
      }
      if (error instanceof ApiError && error.errors) {
        applyServerErrors(error)
        return
      }
      onError(errorMessage(error))
    }
  }

  const handleSubmit = async (values: ExpenseFormValues) => {
    if (expense) {
      await handleUpdate(expense.id, values)
    } else {
      await handleCreate(values)
    }
  }

  return (
    <ExpenseForm
      key={expense ? expense.id : 'create'}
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

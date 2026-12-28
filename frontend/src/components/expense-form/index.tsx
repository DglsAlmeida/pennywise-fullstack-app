import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { CategoryDto, ExpensePayload } from '../../api/types'
import { errorMessage, fieldErrors, isNotFoundError } from '../../lib/errors'
import { dateKeyLocal, formatMonthName } from '../../lib/format'
import { CATEGORY_NAMES, expenseSchema, type ExpenseFormValues } from '../../lib/validation'

type ExpenseFormProps = {
  mode: 'create' | 'edit'
  month: string
  categories: CategoryDto[]
  initialValue?: ExpenseFormValues
  submitting?: boolean
  onSubmit: (payload: ExpensePayload) => Promise<void> | void
  onCancel: () => void
  onError?: (message: string) => void
  onNotFound?: () => void
}

const toPayload = (values: ExpenseFormValues): ExpensePayload => ({
  description: values.description.trim(),
  category: values.category,
  date: values.date,
  amount: Number(values.amount),
})

type ExpenseFormField = keyof ExpenseFormValues

const isExpenseFormField = (field: string): field is ExpenseFormField =>
  field === 'description' || field === 'category' || field === 'date' || field === 'amount'

export const ExpenseForm = ({
  mode,
  month,
  categories,
  initialValue,
  submitting = false,
  onSubmit,
  onCancel,
  onError,
  onNotFound,
}: ExpenseFormProps) => {
  const {
    register,
    handleSubmit,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    mode: 'onTouched',
    defaultValues: initialValue ?? {
      description: '',
      category: 'Groceries',
      date: dateKeyLocal(new Date()),
      amount: '',
    },
  })

  const orderedCategories = [...categories].sort((a, b) => {
    const aIndex = CATEGORY_NAMES.indexOf(a.name as (typeof CATEGORY_NAMES)[number])
    const bIndex = CATEGORY_NAMES.indexOf(b.name as (typeof CATEGORY_NAMES)[number])
    return aIndex - bIndex
  })
  
  const options =
    orderedCategories.length > 0
      ? orderedCategories.map((category) => category.name)
      : [...CATEGORY_NAMES]

  const disabled = submitting || isSubmitting

  return (
    <section aria-label="Expense entry form" className="expense-panel-enter">
      <article className="w-full p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
        <header className="flex items-center justify-between gap-gutter-md mb-gutter-md">
          <div>
            <h2 className="font-headline text-title-lg text-light-on-surface">
              {mode === 'create' ? 'New expense' : 'Edit expense'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {mode === 'create'
                ? `Add a transaction to your ${formatMonthName(month)} ledger.`
                : `Update this transaction in your ${formatMonthName(month)} ledger.`}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close expense form"
            onClick={onCancel}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <form
          noValidate
          onSubmit={handleSubmit(async (values) => {
            clearErrors()
            try {
              await onSubmit(toPayload(values))
            } catch (error) {
              if (mode === 'edit' && isNotFoundError(error)) {
                onCancel()
                onError?.(errorMessage(error))
                onNotFound?.()
                return
              }
              const errors = fieldErrors(error)
              if (errors) {
                for (const [field, message] of Object.entries(errors)) {
                  if (isExpenseFormField(field)) {
                    setError(field, { type: 'server', message })
                  }
                }
                return
              }
              onError?.(errorMessage(error))
            }
          })}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-gutter-md items-end"
        >
          <div className="lg:col-span-4">
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-md text-light-on-surface">Description</span>
              <input
                type="text"
                placeholder="e.g. Trader Joe's Market"
                aria-invalid={errors.description ? 'true' : undefined}
                aria-describedby={errors.description ? 'description-error' : undefined}
                className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                {...register('description')}
              />
            </label>
            {errors.description ? (
              <p id="description-error" className="mt-gutter-xs font-body text-body-sm text-light-error">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="lg:col-span-3">
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-md text-light-on-surface">Category</span>
              <select
                aria-invalid={errors.category ? 'true' : undefined}
                aria-describedby={errors.category ? 'category-error' : undefined}
                className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                {...register('category')}
              >
                {options.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {errors.category ? (
              <p id="category-error" className="mt-gutter-xs font-body text-body-sm text-light-error">
                {errors.category.message}
              </p>
            ) : null}
          </div>

          <div className="lg:col-span-2">
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-md text-light-on-surface">Date</span>
              <input
                type="date"
                aria-invalid={errors.date ? 'true' : undefined}
                aria-describedby={errors.date ? 'date-error' : undefined}
                className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                {...register('date')}
              />
            </label>
            {errors.date ? (
              <p id="date-error" className="mt-gutter-xs font-body text-body-sm text-light-error">
                {errors.date.message}
              </p>
            ) : null}
          </div>

          <div className="lg:col-span-3 flex items-end gap-gutter-sm">
            <div className="flex-1">
              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-md text-light-on-surface">Amount ($)</span>
                <input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  aria-invalid={errors.amount ? 'true' : undefined}
                  aria-describedby={errors.amount ? 'amount-error' : undefined}
                  className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  {...register('amount')}
                />
              </label>
              {errors.amount ? (
                <p id="amount-error" className="mt-gutter-xs font-body text-body-sm text-light-error">
                  {errors.amount.message}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={disabled}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              Save entry
            </button>
          </div>
        </form>
      </article>
    </section>
  )
}

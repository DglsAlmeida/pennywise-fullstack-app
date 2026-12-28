import { useMemo, useState } from 'react'
import type { ExpenseDto, ExpensePayload } from '../../api/types'
import { ErrorBanner } from '../../components/error-banner'
import { Header } from '../../components/header'
import { useCategories } from '../../features/categories/queries'
import { useCreateExpense, useDeleteExpense, useUpdateExpense } from '../../features/expenses/mutations'
import { useExpenses, useSummary } from '../../features/expenses/queries'
import { errorMessage } from '../../lib/errors'
import { monthKeyLocal } from '../../lib/format'
import { CATEGORY_NAMES } from '../../lib/validation'
import { ExpenseFormSection } from './expense-form-section'
import { LedgerSection } from './ledger-section'
import { SummarySection } from './summary-section'

export const LedgerPage = () => {
  const month = useMemo(() => monthKeyLocal(new Date()), [])
  const summary = useSummary(month)
  const expenses = useExpenses(month)
  const categories = useCategories()
  const createExpense = useCreateExpense(month)
  const updateExpense = useUpdateExpense(month)
  const deleteExpense = useDeleteExpense(month)

  const [formOpen, setFormOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<ExpenseDto | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const busy =
    summary.isFetching ||
    expenses.isFetching ||
    categories.isFetching ||
    createExpense.isPending ||
    updateExpense.isPending ||
    deleteExpense.isPending

  const categoryNames =
    categories.data && categories.data.length > 0
      ? categories.data.map((category) => category.name)
      : [...CATEGORY_NAMES]

  const reloadMonth = () => {
    void expenses.refetch()
    void summary.refetch()
  }

  const retry = () => {
    setActionError(null)
    reloadMonth()
  }

  const openCreateForm = () => {
    setEditingExpense(null)
    setFormOpen(true)
  }

  const openEditForm = (expense: ExpenseDto) => {
    setEditingExpense(expense)
    setActionError(null)
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingExpense(null)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="w-full max-w-6xl mx-auto px-page-margin py-section flex flex-col gap-section">
        <Header month={month} expanded={formOpen} onAdd={openCreateForm} />

        <main className="flex flex-col gap-section">
          {busy ? (
            <p role="status" aria-live="polite" className="font-label text-label-md text-light-on-surface-variant">
              Loading...
            </p>
          ) : null}

          {actionError || expenses.isError || summary.isError ? (
            <ErrorBanner
              message={actionError ?? errorMessage(expenses.error ?? summary.error)}
              onRetry={retry}
            />
          ) : null}

          <SummarySection summary={summary.data} isLoading={summary.isLoading} />

          {formOpen ? (
            <ExpenseFormSection
              key={editingExpense ? editingExpense.id : 'create'}
              month={month}
              categories={categories.data ?? []}
              expense={editingExpense}
              submitting={createExpense.isPending || updateExpense.isPending}
              onCreate={(payload: ExpensePayload) => createExpense.mutateAsync(payload)}
              onUpdate={(id, payload) => updateExpense.mutateAsync({ id, ...payload })}
              onClose={closeForm}
              onError={setActionError}
              onNotFound={reloadMonth}
            />
          ) : null}

          <LedgerSection
            categories={categoryNames}
            expenses={expenses.data}
            isLoading={expenses.isLoading}
            onEdit={openEditForm}
            onDelete={(id) => deleteExpense.mutateAsync(id)}
            onError={setActionError}
            onRefresh={reloadMonth}
          />
        </main>
      </div>
    </div>
  )
}

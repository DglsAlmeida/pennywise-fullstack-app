import { useCallback, useMemo, useState } from 'react'
import { useIsFetching, useIsMutating, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../api/query-keys'
import type { ExpenseDto } from '../../api/types'
import { ErrorBanner } from '../../components/error-banner'
import { Header } from '../../components/header'
import { errorMessage } from '../../lib/errors'
import { monthKeyLocal } from '../../lib/format'
import { ExpenseFormSection } from './expense-form-section'
import { LedgerSection } from './ledger-section'
import { SummarySection } from './summary-section'

export const LedgerPage = () => {
  const month = useMemo(() => monthKeyLocal(new Date()), [])
  const queryClient = useQueryClient()
  const isFetching = useIsFetching()
  const isMutating = useIsMutating()

  const [formOpen, setFormOpen] = useState(false)
  const [formInstance, setFormInstance] = useState(0)
  const [editingExpense, setEditingExpense] = useState<ExpenseDto | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [summaryError, setSummaryError] = useState<unknown>(null)
  const [expensesError, setExpensesError] = useState<unknown>(null)

  const busy = isFetching > 0 || isMutating > 0
  const queryError = expensesError ?? summaryError

  const reloadMonth = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.expenses.month(month) })
    void queryClient.invalidateQueries({ queryKey: queryKeys.summary.month(month) })
  }, [month, queryClient])

  const retry = useCallback(() => {
    setActionError(null)
    reloadMonth()
  }, [reloadMonth])

  const openCreateForm = useCallback(() => {
    setEditingExpense(null)
    setFormInstance((current) => current + 1)
    setFormOpen(true)
  }, [])

  const openEditForm = useCallback((expense: ExpenseDto) => {
    setEditingExpense(expense)
    setActionError(null)
    setFormInstance((current) => current + 1)
    setFormOpen(true)
  }, [])

  const closeForm = useCallback(() => {
    setFormOpen(false)
    setEditingExpense(null)
  }, [])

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

          {actionError || queryError ? (
            <ErrorBanner
              message={actionError ?? errorMessage(queryError)}
              onRetry={retry}
            />
          ) : null}

          <SummarySection month={month} onQueryError={setSummaryError} />

          {formOpen ? (
            <ExpenseFormSection
              key={formInstance}
              month={month}
              expense={editingExpense}
              onClose={closeForm}
              onError={setActionError}
              onReload={reloadMonth}
            />
          ) : null}

          <LedgerSection
            month={month}
            onEdit={openEditForm}
            onError={setActionError}
            onQueryError={setExpensesError}
            onReload={reloadMonth}
          />
        </main>
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { ApiError } from '../api/client'
import type { ExpenseDto } from '../api/types'
import { useCategories } from '../features/categories/queries'
import { useCreateExpense, useDeleteExpense, useUpdateExpense } from '../features/expenses/mutations'
import { useExpenses, useSummary } from '../features/expenses/queries'
import { CategoryChart } from '../components/category-chart'
import { EmptyState } from '../components/empty-state'
import { ErrorBanner } from '../components/error-banner'
import { ExpenseForm } from '../components/expense-form'
import { ExpenseTable } from '../components/expense-table'
import { Header } from '../components/header'
import { LedgerToolbar } from '../components/ledger-toolbar'
import { SummaryCards } from '../components/summary-cards'
import { monthKeyLocal } from '../lib/format'
import {
  defaultSort,
  filterExpenses,
  nextSortState,
  sortExpenses,
  type SortField,
  type SortState,
} from '../lib/ledger'
import { CATEGORY_NAMES, type CategoryName, type ExpenseFormValues } from '../lib/validation'

const App = () => {
  const month = useMemo(() => monthKeyLocal(new Date()), [])
  const summary = useSummary(month)
  const expenses = useExpenses(month)
  const categories = useCategories()
  const createExpense = useCreateExpense(month)
  const updateExpense = useUpdateExpense(month)
  const deleteExpense = useDeleteExpense(month)

  const [formOpen, setFormOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<ExpenseDto | null>(null)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [confirmingId, setConfirmingId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sort, setSort] = useState<SortState>(defaultSort)
  const [sortIndicated, setSortIndicated] = useState(false)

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

  const visibleExpenses = useMemo(
    () =>
      sortExpenses(
        filterExpenses(expenses.data ?? [], { query, category: categoryFilter }),
        sort,
      ),
    [expenses.data, query, categoryFilter, sort],
  )

  const clearFilters = () => {
    setQuery('')
    setCategoryFilter('All')
  }

  const toggleSort = (field: SortField) => {
    setSortIndicated(true)
    setSort((current) => nextSortState(current, field))
  }

  const retry = () => {
    setActionError(null)
    void expenses.refetch()
    void summary.refetch()
  }

  const errorMessage = (error: unknown) =>
    error instanceof Error && error.message
      ? error.message
      : 'Something went wrong. Please try again.'

  const openCreateForm = () => {
    setEditingExpense(null)
    setServerErrors({})
    setFormOpen(true)
  }

  const openEditForm = (expense: ExpenseDto) => {
    setEditingExpense(expense)
    setServerErrors({})
    setActionError(null)
    setConfirmingId(null)
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingExpense(null)
    setServerErrors({})
  }

  const applyServerErrors = (error: unknown) => {
    if (error instanceof ApiError && error.errors) {
      setServerErrors(
        Object.fromEntries(
          Object.entries(error.errors).map(([field, messages]) => [field, messages[0] ?? '']),
        ),
      )
    }
  }

  const handleCreate = async (values: ExpenseFormValues) => {
    setServerErrors({})
    setActionError(null)
    try {
      await createExpense.mutateAsync({
        description: values.description.trim(),
        category: values.category,
        date: values.date,
        amount: Number(values.amount),
      })
      closeForm()
    } catch (error) {
      if (error instanceof ApiError && error.errors) {
        applyServerErrors(error)
        return
      }
      setActionError(errorMessage(error))
    }
  }

  const handleUpdate = async (id: number, values: ExpenseFormValues) => {
    setServerErrors({})
    setActionError(null)
    try {
      await updateExpense.mutateAsync({
        id,
        description: values.description.trim(),
        category: values.category,
        date: values.date,
        amount: Number(values.amount),
      })
      closeForm()
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        closeForm()
        setActionError(errorMessage(error))
        void expenses.refetch()
        void summary.refetch()
        return
      }
      if (error instanceof ApiError && error.errors) {
        applyServerErrors(error)
        return
      }
      setActionError(errorMessage(error))
    }
  }

  const handleDelete = async (id: number) => {
    setActionError(null)
    try {
      await deleteExpense.mutateAsync(id)
    } catch (error) {
      setActionError(errorMessage(error))
      if (error instanceof ApiError && error.status === 404) {
        void expenses.refetch()
        void summary.refetch()
      }
    } finally {
      setConfirmingId(null)
    }
  }

  const handleSubmit = async (values: ExpenseFormValues) => {
    if (editingExpense) {
      await handleUpdate(editingExpense.id, values)
    } else {
      await handleCreate(values)
    }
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
              message={
                actionError ??
                errorMessage(expenses.error ?? summary.error)
              }
              onRetry={retry}
            />
          ) : null}

          {summary.data ? (
            <>
              <SummaryCards summary={summary.data} />
              <CategoryChart summary={summary.data} />
            </>
          ) : summary.isLoading ? (
            <p className="font-body text-body-md text-light-on-surface-variant">
              Loading summary...
            </p>
          ) : null}

          {formOpen ? (
            <ExpenseForm
              key={editingExpense ? editingExpense.id : 'create'}
              mode={editingExpense ? 'edit' : 'create'}
              month={month}
              categories={categories.data ?? []}
              initialValue={
                editingExpense
                  ? {
                      description: editingExpense.description,
                      category: editingExpense.category as CategoryName,
                      date: editingExpense.date,
                      amount: editingExpense.amount.toFixed(2),
                    }
                  : undefined
              }
              submitting={createExpense.isPending || updateExpense.isPending}
              serverErrors={serverErrors}
              onSubmit={handleSubmit}
              onCancel={closeForm}
            />
          ) : null}

          <section aria-label="Expense transactions" className="flex flex-col gap-gutter-md">
            <LedgerToolbar
              categories={categoryNames}
              query={query}
              category={categoryFilter}
              onQueryChange={setQuery}
              onCategoryChange={setCategoryFilter}
            />
            {expenses.data ? (
              <ExpenseTable
                expenses={visibleExpenses}
                sort={sort}
                sortIndicated={sortIndicated}
                onSort={toggleSort}
                onEdit={openEditForm}
                confirmingId={confirmingId}
                onDeleteRequest={(id) => {
                  setActionError(null)
                  setConfirmingId(id)
                }}
                onConfirmDelete={handleDelete}
                onCancelDelete={() => setConfirmingId(null)}
                emptyState={
                  visibleExpenses.length === 0 ? <EmptyState onClear={clearFilters} /> : undefined
                }
              />
            ) : expenses.isLoading ? (
              <p className="font-body text-body-md text-light-on-surface-variant">
                Loading expenses...
              </p>
            ) : null}
          </section>
        </main>
      </div>
    </div>
  )
}

export default App

import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { useCategories } from '../../features/categories/queries'
import { useDeleteExpense } from '../../features/expenses/mutations'
import { useExpenses } from '../../features/expenses/queries'
import type { ExpenseDto } from '../../api/types'
import { EmptyState } from '../../components/empty-state'
import { ExpenseTable } from '../../components/expense-table'
import { LedgerToolbar } from '../../components/ledger-toolbar'
import { errorMessage, isNotFoundError } from '../../lib/errors'
import {
  defaultSort,
  filterExpenses,
  nextSortState,
  sortExpenses,
  type SortField,
  type SortState,
} from '../../lib/ledger'
import { CATEGORY_NAMES } from '../../lib/validation'

type LedgerSectionProps = {
  month: string
  onEdit: (expense: ExpenseDto) => void
  onError: (message: string | null) => void
  onQueryError: (error: unknown) => void
  onReload: () => void
}

export const LedgerSection = memo(({
  month,
  onEdit,
  onError,
  onQueryError,
  onReload,
}: LedgerSectionProps) => {
  const expenses = useExpenses(month)
  const categories = useCategories()
  const { mutateAsync: deleteExpenseAsync } = useDeleteExpense(month)
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sort, setSort] = useState<SortState>(defaultSort)
  const [sortIndicated, setSortIndicated] = useState(false)
  const [confirmingId, setConfirmingId] = useState<number | null>(null)

  useEffect(() => {
    onQueryError(expenses.error)
  }, [onQueryError, expenses.error])

  const categoryNames = useMemo(
    () =>
      categories.data && categories.data.length > 0
        ? categories.data.map((category) => category.name)
        : [...CATEGORY_NAMES],
    [categories.data],
  )

  const visibleExpenses = useMemo(
    () =>
      sortExpenses(
        filterExpenses(expenses.data ?? [], { query, category: categoryFilter }),
        sort,
      ),
    [expenses.data, query, categoryFilter, sort],
  )

  const clearFilters = useCallback(() => {
    setQuery('')
    setCategoryFilter('All')
  }, [])

  const toggleSort = useCallback((field: SortField) => {
    setSortIndicated(true)
    setSort((current) => nextSortState(current, field))
  }, [])

  const handleEdit = useCallback(
    (expense: ExpenseDto) => {
      setConfirmingId(null)
      onEdit(expense)
    },
    [onEdit],
  )

  const handleDeleteRequest = useCallback(
    (id: number) => {
      onError(null)
      setConfirmingId(id)
    },
    [onError],
  )

  const handleCancelDelete = useCallback(() => setConfirmingId(null), [])

  const handleDelete = useCallback(
    async (id: number) => {
      onError(null)
      try {
        await deleteExpenseAsync(id)
      } catch (error) {
        onError(errorMessage(error))
        if (isNotFoundError(error)) {
          onReload()
        }
      } finally {
        setConfirmingId(null)
      }
    },
    [deleteExpenseAsync, onError, onReload],
  )

  return (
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
          onEdit={handleEdit}
          confirmingId={confirmingId}
          onDeleteRequest={handleDeleteRequest}
          onConfirmDelete={handleDelete}
          onCancelDelete={handleCancelDelete}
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
  )
})

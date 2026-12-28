import { memo, useCallback, useMemo, useState } from 'react'
import { ApiError } from '../../api/client'
import type { ExpenseDto } from '../../api/types'
import { EmptyState } from '../../components/empty-state'
import { ExpenseTable } from '../../components/expense-table'
import { LedgerToolbar } from '../../components/ledger-toolbar'
import { errorMessage } from '../../lib/errors'
import {
  defaultSort,
  filterExpenses,
  nextSortState,
  sortExpenses,
  type SortField,
  type SortState,
} from '../../lib/ledger'

type LedgerSectionProps = {
  categories: string[]
  expenses?: ExpenseDto[]
  isLoading: boolean
  onEdit: (expense: ExpenseDto) => void
  onDelete: (id: number) => Promise<unknown>
  onError: (message: string | null) => void
  onRefresh: () => void
}

export const LedgerSection = memo(({
  categories,
  expenses,
  isLoading,
  onEdit,
  onDelete,
  onError,
  onRefresh,
}: LedgerSectionProps) => {
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sort, setSort] = useState<SortState>(defaultSort)
  const [sortIndicated, setSortIndicated] = useState(false)
  const [confirmingId, setConfirmingId] = useState<number | null>(null)

  const visibleExpenses = useMemo(
    () =>
      sortExpenses(
        filterExpenses(expenses ?? [], { query, category: categoryFilter }),
        sort,
      ),
    [expenses, query, categoryFilter, sort],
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
        await onDelete(id)
      } catch (error) {
        onError(errorMessage(error))
        if (error instanceof ApiError && error.status === 404) {
          onRefresh()
        }
      } finally {
        setConfirmingId(null)
      }
    },
    [onDelete, onError, onRefresh],
  )

  return (
    <section aria-label="Expense transactions" className="flex flex-col gap-gutter-md">
      <LedgerToolbar
        categories={categories}
        query={query}
        category={categoryFilter}
        onQueryChange={setQuery}
        onCategoryChange={setCategoryFilter}
      />
      {expenses ? (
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
      ) : isLoading ? (
        <p className="font-body text-body-md text-light-on-surface-variant">
          Loading expenses...
        </p>
      ) : null}
    </section>
  )
})

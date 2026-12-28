import { memo, useCallback, useMemo, useState } from 'react'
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
import type { LedgerActions } from './actions'

type LedgerSectionProps = {
  categories: string[]
  expenses?: ExpenseDto[]
  isLoading: boolean
  actions: LedgerActions
  onEdit: (expense: ExpenseDto) => void
}

export const LedgerSection = memo(({
  categories,
  expenses,
  isLoading,
  actions,
  onEdit,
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
      actions.reportError(null)
      setConfirmingId(id)
    },
    [actions],
  )

  const handleCancelDelete = useCallback(() => setConfirmingId(null), [])

  const handleDelete = useCallback(
    async (id: number) => {
      actions.reportError(null)
      try {
        await actions.deleteExpense(id)
      } catch (error) {
        actions.reportError(errorMessage(error))
        if (isNotFoundError(error)) {
          actions.reloadMonth()
        }
      } finally {
        setConfirmingId(null)
      }
    },
    [actions],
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

import type { ReactNode } from 'react'
import type { ExpenseDto } from '../../api/types'
import { formatCurrency, formatDate, toCents } from '../../lib/format'
import type { SortField, SortState } from '../../lib/ledger'

type ExpenseTableProps = {
  expenses: ExpenseDto[]
  sort: SortState
  onSort: (field: SortField) => void
  onEdit: (expense: ExpenseDto) => void
  sortIndicated: boolean
  confirmingId: number | null
  onDeleteRequest: (id: number) => void
  onConfirmDelete: (id: number) => void
  onCancelDelete: () => void
  emptyState?: ReactNode
}

const SortIcon = ({ field, sort, indicated }: { field: SortField; sort: SortState; indicated: boolean }) => {
  const icon =
    !indicated || sort.field !== field ? 'unfold_more' : sort.direction === 'asc' ? 'arrow_upward' : 'arrow_downward'
  return (
    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
      {icon}
    </span>
  )
}

export const ExpenseTable = ({
  expenses,
  sort,
  sortIndicated,
  onSort,
  onEdit,
  confirmingId,
  onDeleteRequest,
  onConfirmDelete,
  onCancelDelete,
  emptyState,
}: ExpenseTableProps) => {
  return (
    <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
      <table className="w-full min-w-[640px] text-left border-collapse">
        <thead>
          <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
            <th
              scope="col"
              aria-sort={
                sort.field === 'date'
                  ? sort.direction === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none'
              }
              className="px-gutter-lg py-3.5 font-label text-label-md text-light-on-surface-variant"
            >
              <button
                type="button"
                onClick={() => onSort('date')}
                className="inline-flex items-center gap-gutter-xs hover:text-light-on-surface focus-visible:outline-none focus-visible:underline"
              >
                <span>Date</span>
                <SortIcon field="date" sort={sort} indicated={sortIndicated} />
              </button>
            </th>
            <th scope="col" className="px-gutter-lg py-3.5 font-label text-label-md text-light-on-surface-variant">
              Description
            </th>
            <th scope="col" className="px-gutter-lg py-3.5 font-label text-label-md text-light-on-surface-variant">
              Category
            </th>
            <th
              scope="col"
              aria-sort={
                sort.field === 'amount'
                  ? sort.direction === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none'
              }
              className="px-gutter-lg py-3.5 font-label text-label-md text-light-on-surface-variant text-right"
            >
              <button
                type="button"
                onClick={() => onSort('amount')}
                className="inline-flex items-center justify-end gap-gutter-xs hover:text-light-on-surface focus-visible:outline-none focus-visible:underline"
              >
                <span>Amount</span>
                <SortIcon field="amount" sort={sort} indicated={sortIndicated} />
              </button>
            </th>
            <th
              scope="col"
              className="px-gutter-lg py-3.5 font-label text-label-md text-light-on-surface-variant text-right"
            >
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {expenses.map((expense) => (
            <tr key={expense.id} className="hover:bg-light-surface-container-low transition-colors">
              <td className="px-gutter-lg py-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {formatDate(expense.date)}
              </td>
              <td className="px-gutter-lg py-4 font-body text-body-md text-light-on-surface">
                {expense.description}
              </td>
              <td className="px-gutter-lg py-4">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
                  {expense.category}
                </span>
              </td>
              <td className="px-gutter-lg py-4 font-mono text-mono-md text-light-on-surface text-right tabular-nums">
                {formatCurrency(toCents(expense.amount))}
              </td>
              <td className="px-gutter-lg py-4 text-right">
                {confirmingId === expense.id ? (
                  <div className="inline-flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => onConfirmDelete(expense.id)}
                      className="inline-flex items-center justify-center px-gutter-sm py-1.5 rounded-md bg-light-error text-light-on-error font-label text-label-md hover:bg-light-on-error-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={onCancelDelete}
                      className="inline-flex items-center justify-center px-gutter-sm py-1.5 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      aria-label={`Edit ${expense.description}`}
                      onClick={() => onEdit(expense)}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        edit
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${expense.description}`}
                      onClick={() => onDeleteRequest(expense.id)}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {emptyState}
    </div>
  )
}

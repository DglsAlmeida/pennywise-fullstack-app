import type { ExpenseDto } from '../api/types'

export type SortField = 'date' | 'amount'
export type SortDirection = 'asc' | 'desc'
export type SortState = {
  field: SortField
  direction: SortDirection
}

export const defaultSort: SortState = { field: 'date', direction: 'desc' }

type FilterOptions = {
  query: string
  category: string
}

export const filterExpenses = (
  expenses: ExpenseDto[],
  { query, category }: FilterOptions,
): ExpenseDto[] => {
  const normalizedQuery = query.trim().toLowerCase()
  return expenses.filter((expense) => {
    const matchesCategory = category === 'All' || expense.category === category
    const matchesQuery =
      normalizedQuery === '' ||
      expense.description.toLowerCase().includes(normalizedQuery) ||
      expense.category.toLowerCase().includes(normalizedQuery)
    return matchesCategory && matchesQuery
  })
}

export const sortExpenses = (expenses: ExpenseDto[], { field, direction }: SortState): ExpenseDto[] => {
  const factor = direction === 'asc' ? 1 : -1
  return [...expenses].sort((a, b) => {
    const comparison =
      field === 'amount' ? a.amount - b.amount : a.date.localeCompare(b.date)
    return comparison * factor
  })
}

export const nextSortState = (current: SortState, field: SortField): SortState => {
  if (current.field === field) {
    return { field, direction: current.direction === 'asc' ? 'desc' : 'asc' }
  }
  return { field, direction: 'desc' }
}

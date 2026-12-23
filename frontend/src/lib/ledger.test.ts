import { describe, expect, it } from 'vitest'
import type { ExpenseDto } from '../api/types'
import { filterExpenses, nextSortState, sortExpenses } from './ledger'

const rows: ExpenseDto[] = [
  { id: 1, description: 'Trader Joe\'s Market', category: 'Groceries', date: '2026-12-22', amount: 84.2 },
  { id: 2, description: 'Blue Bottle Coffee', category: 'Dining', date: '2026-12-20', amount: 14.5 },
  { id: 3, description: 'City Electric & Gas', category: 'Utilities', date: '2026-12-18', amount: 112.8 },
]

describe('ledger', () => {
  it('PW-17 filters by trimmed case-insensitive description or category without mutating', () => {
    const before = [...rows]
    expect(filterExpenses(rows, { query: '  MARKET ', category: 'All' }).map((row) => row.id)).toEqual([1])
    expect(filterExpenses(rows, { query: 'dining', category: 'All' }).map((row) => row.id)).toEqual([2])
    expect(filterExpenses(rows, { query: '', category: 'Utilities' }).map((row) => row.id)).toEqual([3])
    expect(filterExpenses(rows, { query: 'market', category: 'Dining' })).toEqual([])
    expect(rows).toEqual(before)
  })

  it('PW-20 sorts by date and amount in both directions without mutating', () => {
    const before = [...rows]
    expect(sortExpenses(rows, { field: 'date', direction: 'asc' }).map((row) => row.id)).toEqual([3, 2, 1])
    expect(sortExpenses(rows, { field: 'date', direction: 'desc' }).map((row) => row.id)).toEqual([1, 2, 3])
    expect(sortExpenses(rows, { field: 'amount', direction: 'desc' }).map((row) => row.id)).toEqual([3, 1, 2])
    expect(sortExpenses(rows, { field: 'amount', direction: 'asc' }).map((row) => row.id)).toEqual([2, 1, 3])
    expect(rows).toEqual(before)
  })

  it('PW-20 toggles direction on the active column and starts descending on a new column', () => {
    expect(nextSortState({ field: 'date', direction: 'desc' }, 'date')).toEqual({
      field: 'date',
      direction: 'asc',
    })
    expect(nextSortState({ field: 'date', direction: 'asc' }, 'date')).toEqual({
      field: 'date',
      direction: 'desc',
    })
    expect(nextSortState({ field: 'date', direction: 'asc' }, 'amount')).toEqual({
      field: 'amount',
      direction: 'desc',
    })
  })
})

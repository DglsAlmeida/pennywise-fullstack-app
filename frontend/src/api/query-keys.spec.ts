import { describe, expect, it } from 'vitest'
import { queryKeys } from './query-keys'

describe('queryKeys', () => {
  it('builds stable feature-scoped keys', () => {
    expect(queryKeys.categories.all).toEqual(['categories'])
    expect(queryKeys.expenses.all).toEqual(['expenses'])
    expect(queryKeys.expenses.month('2026-12')).toEqual(['expenses', '2026-12'])
    expect(queryKeys.summary.all).toEqual(['summary'])
    expect(queryKeys.summary.month('2026-12')).toEqual(['summary', '2026-12'])
  })
})

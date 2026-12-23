import { describe, expect, it } from 'vitest'
import { CATEGORY_NAMES, expenseSchema, isValidCalendarDate } from './validation'

const valid = {
  description: "Trader Joe's Market",
  category: 'Groceries',
  date: '2026-12-22',
  amount: '84.20',
}

describe('expenseSchema', () => {
  it('PW-12 rejects empty, whitespace, and over-120-character descriptions', () => {
    for (const description of ['', '   ', 'x'.repeat(121)]) {
      const result = expenseSchema.safeParse({ ...valid, description })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Description must be 1 to 120 characters')
      }
    }
    expect(expenseSchema.safeParse({ ...valid, description: 'x'.repeat(120) }).success).toBe(true)
  })

  it('PW-13 rejects missing, zero, negative, over-limit, and over-precision amounts', () => {
    for (const amount of ['', '0', '0.00', '-5', '-0.01', '1000000.01', '12.345', 'abc']) {
      const result = expenseSchema.safeParse({ ...valid, amount })
      expect(result.success).toBe(false)
      if (!result.success) {
        const message = result.error.issues.find((issue) => issue.path[0] === 'amount')?.message
        expect(message).toBe('Amount must be between 0.01 and 1,000,000 with at most 2 decimals')
      }
    }
    expect(expenseSchema.safeParse({ ...valid, amount: '0.01' }).success).toBe(true)
    expect(expenseSchema.safeParse({ ...valid, amount: '1000000' }).success).toBe(true)
  })

  it('PW-14 rejects missing or invalid calendar dates and unknown categories', () => {
    for (const date of ['', '2026-02-30', '2026-13-01', '23-12-2026', '2026-1-1']) {
      const result = expenseSchema.safeParse({ ...valid, date })
      expect(result.success).toBe(false)
      if (!result.success) {
        const message = result.error.issues.find((issue) => issue.path[0] === 'date')?.message
        expect(message).toBe('Date must be a valid calendar date')
      }
    }
    expect(isValidCalendarDate('2028-02-29')).toBe(true)
    expect(isValidCalendarDate('2026-02-29')).toBe(false)

    const unknownCategory = expenseSchema.safeParse({ ...valid, category: 'Shopping' })
    expect(unknownCategory.success).toBe(false)
    if (!unknownCategory.success) {
      const message = unknownCategory.error.issues.find((issue) => issue.path[0] === 'category')?.message
      expect(message).toBe('Category must be one of the five allowed categories')
    }

    for (const category of CATEGORY_NAMES) {
      expect(expenseSchema.safeParse({ ...valid, category }).success).toBe(true)
    }
  })
})

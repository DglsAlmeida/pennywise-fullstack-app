import { describe, expect, it } from 'vitest'
import { formatCurrency, formatDate, formatMonth, monthKeyLocal, percentHalfUp, toCents } from './format'

describe('format', () => {
  it('PW-01 formats cents as a grouped US dollar amount', () => {
    expect(formatCurrency(184250)).toBe('$1,842.50')
    expect(formatCurrency(0)).toBe('$0.00')
    expect(formatCurrency(125000)).toBe('$1,250.00')
  })

  it('PW-03 formats negative cents with a leading minus sign', () => {
    expect(formatCurrency(-20000)).toBe('-$200.00')
  })

  it('PW-16 formats ISO dates as abbreviated month, day, and year', () => {
    expect(formatDate('2026-12-22')).toBe('Dec 22, 2026')
    expect(formatDate('2026-12-01')).toBe('Dec 1, 2026')
  })

  it('PW-05 formats a month key as month and year', () => {
    expect(formatMonth('2026-12')).toBe('December 2026')
  })

  it('PW-31 rounds percentages half up using integer cents', () => {
    expect(percentHalfUp(1, 8)).toBe(13)
    expect(percentHalfUp(3, 8)).toBe(38)
    expect(percentHalfUp(1, 3)).toBe(33)
    expect(percentHalfUp(2, 3)).toBe(67)
    expect(percentHalfUp(10, 0)).toBe(0)
  })

  it('PW-49 builds the local month key from the browser date', () => {
    expect(monthKeyLocal(new Date(2026, 11, 23))).toBe('2026-12')
    expect(monthKeyLocal(new Date(2027, 0, 1))).toBe('2027-01')
  })

  it('PW-33 converts decimal API amounts to integer cents', () => {
    expect(toCents(84.2)).toBe(8420)
    expect(toCents(1250)).toBe(125000)
  })
})

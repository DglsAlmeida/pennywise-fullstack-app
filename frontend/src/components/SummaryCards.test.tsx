import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { SummaryDto } from '../api/types'
import { SummaryCards } from './SummaryCards'

function makeSummary(overrides: Partial<SummaryDto> = {}): SummaryDto {
  return {
    month: '2026-12',
    totalSpent: 1842.5,
    transactionCount: 7,
    budget: 3000,
    remaining: 1157.5,
    topCategory: { name: 'Housing', amount: 1250, percentage: 68 },
    categories: [
      { name: 'Housing', color: '#7B4400', amount: 1250, percentage: 68 },
      { name: 'Groceries', color: '#37675A', amount: 230.5, percentage: 13 },
    ],
    ...overrides,
  }
}

describe('SummaryCards', () => {
  it('PW-01 shows total spent and the transaction count line for the month', () => {
    render(<SummaryCards summary={makeSummary()} />)

    expect(screen.getByText('Total spent')).toBeInTheDocument()
    expect(screen.getByText('$1,842.50')).toBeInTheDocument()
    expect(screen.getByText('7 transactions in December')).toBeInTheDocument()
  })

  it('PW-02 shows remaining budget and the half-up spend-to-budget percentage', () => {
    render(<SummaryCards summary={makeSummary()} />)

    expect(screen.getByText('Remaining budget')).toBeInTheDocument()
    expect(screen.getByText('$1,157.50')).toBeInTheDocument()
    expect(screen.getByText('61% of $3,000.00 monthly cap')).toBeInTheDocument()
    expect(screen.getByTestId('budget-progress')).toHaveStyle({ width: '61%' })
    expect(screen.getByTestId('budget-progress')).toHaveClass('bg-light-secondary')
  })

  it('PW-03 shows an over-budget remainder with a leading minus and a full error-colored bar', () => {
    render(
      <SummaryCards
        summary={makeSummary({
          totalSpent: 3200,
          remaining: -200,
          topCategory: { name: 'Housing', amount: 3200, percentage: 100 },
        })}
      />,
    )

    expect(screen.getByText('-$200.00')).toBeInTheDocument()
    const bar = screen.getByTestId('budget-progress')
    expect(bar).toHaveClass('bg-light-error')
    expect(bar).toHaveStyle({ width: '100%' })
    const label = screen.getByText('107% of $3,000.00 monthly cap')
    expect(label).toHaveClass('text-light-error')
  })

  it('PW-04 shows the top category name, amount, and share of total spend', () => {
    render(<SummaryCards summary={makeSummary()} />)

    expect(screen.getByText('Top category')).toBeInTheDocument()
    expect(screen.getByText('Housing')).toBeInTheDocument()
    expect(screen.getByText('$1,250.00 · 68% of total spend')).toBeInTheDocument()
  })

  it('PW-05 shows the zero state when the month has no expenses', () => {
    render(
      <SummaryCards
        summary={makeSummary({
          totalSpent: 0,
          transactionCount: 0,
          remaining: 3000,
          topCategory: null,
          categories: [],
        })}
      />,
    )

    expect(screen.getByText('$0.00')).toBeInTheDocument()
    expect(screen.getByText('0 transactions in December')).toBeInTheDocument()
    expect(screen.getByText('$3,000.00')).toBeInTheDocument()
    expect(screen.getByText('0% of $3,000.00 monthly cap')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.getByText('$0.00 · 0% of total spend')).toBeInTheDocument()
  })
})

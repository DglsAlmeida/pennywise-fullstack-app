import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { SummaryDto } from '../api/types'
import { CategoryChart } from './CategoryChart'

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
      { name: 'Groceries', color: '#37675A', amount: 592.5, percentage: 32 },
    ],
    ...overrides,
  }
}

describe('CategoryChart', () => {
  it('PW-30 shows the donut with the month total, a segment and bar per spending category, and the count', () => {
    render(<CategoryChart summary={makeSummary()} />)

    expect(screen.getByText('Spending by category')).toBeInTheDocument()
    expect(screen.getByText('Share of December expenses across active budget categories.')).toBeInTheDocument()
    expect(screen.getByText('2 categories')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Expense breakdown donut chart' })).toBeInTheDocument()
    expect(screen.getByText('Total')).toBeInTheDocument()
    expect(screen.getByText('$1,842.50')).toBeInTheDocument()

    const segments = screen.getAllByTestId('donut-segment')
    expect(segments).toHaveLength(2)
    expect(segments[0]).toHaveAttribute('stroke', '#7B4400')
    expect(segments[1]).toHaveAttribute('stroke', '#37675A')

    expect(screen.getByText('Housing')).toBeInTheDocument()
    expect(screen.getByText('$1,250.00 (68%)')).toBeInTheDocument()
    expect(screen.getByText('Groceries')).toBeInTheDocument()
    expect(screen.getByText('$592.50 (32%)')).toBeInTheDocument()
    expect(screen.getAllByTestId('category-bar')).toHaveLength(2)
  })

  it('PW-31 displays each category percentage and rounds half up from category totals', () => {
    render(
      <CategoryChart
        summary={makeSummary({
          totalSpent: 8,
          categories: [
            { name: 'Dining', color: '#005878', amount: 7, percentage: 88 },
            { name: 'Transit', color: '#857466', amount: 1, percentage: 13 },
          ],
        })}
      />,
    )

    expect(screen.getByText('$7.00 (88%)')).toBeInTheDocument()
    expect(screen.getByText('$1.00 (13%)')).toBeInTheDocument()

    const fills = screen.getAllByTestId('category-bar-fill')
    expect(fills).toHaveLength(2)
    expect(fills[0]).toHaveStyle({ width: '87.5%' })
    expect(fills[1]).toHaveStyle({ width: '12.5%' })
  })

  it('PW-32 shows the empty chart state with no segments or bars', () => {
    render(
      <CategoryChart
        summary={makeSummary({
          totalSpent: 0,
          transactionCount: 0,
          remaining: 3000,
          topCategory: null,
          categories: [],
        })}
      />,
    )

    expect(screen.getByText('0 categories')).toBeInTheDocument()
    expect(screen.getByText('No spending yet for this month.')).toBeInTheDocument()
    expect(screen.queryAllByTestId('donut-segment')).toHaveLength(0)
    expect(screen.queryAllByTestId('category-bar')).toHaveLength(0)
  })
})

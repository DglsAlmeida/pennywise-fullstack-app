import type { SummaryDto } from '../../api/types'
import { formatCurrency, formatMonthName, toCents } from '../../lib/format'

type CategoryChartProps = {
  summary: SummaryDto
}

const RADIUS = 68
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export const CategoryChart = ({ summary }: CategoryChartProps) => {
  const totalCents = toCents(summary.totalSpent)
  const categories = summary.categories
  const countLabel = `${categories.length} ${categories.length === 1 ? 'category' : 'categories'}`
  const monthName = formatMonthName(summary.month)

  const segments = categories
    .filter((category) => toCents(category.amount) > 0 && totalCents > 0)
    .reduce<{
      items: { name: string; color: string; length: number; offset: number }[]
      offset: number
    }>(
      (acc, category) => {
        const share = toCents(category.amount) / totalCents
        const segmentLength = share * CIRCUMFERENCE
        return {
          items: [
            ...acc.items,
            {
              name: category.name,
              color: category.color,
              length: segmentLength,
              offset: acc.offset,
            },
          ],
          offset: acc.offset + segmentLength,
        }
      },
      { items: [], offset: 0 },
    ).items

  return (
    <section aria-label="Expense categories breakdown">
      <article className="w-full flex flex-col gap-gutter-lg p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-xs">
          <div>
            <h2 className="font-headline text-title-lg text-light-on-surface">Spending by category</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Share of {monthName} expenses across active budget categories.
            </p>
          </div>
          <span className="font-label text-label-md text-light-on-surface-variant">{countLabel}</span>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center lg:min-h-[204px]">
          <div className="lg:col-span-4 flex items-center justify-center">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg
                viewBox="0 0 180 180"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label="Expense breakdown donut chart"
              >
                <circle cx="90" cy="90" r={RADIUS} fill="none" stroke="#EFEEEB" strokeWidth="20" />
                <g>
                  {segments.map((segment) => (
                    <circle
                      key={segment.name}
                      data-testid="donut-segment"
                      cx="90"
                      cy="90"
                      r={RADIUS}
                      fill="none"
                      stroke={segment.color}
                      strokeWidth="20"
                      strokeDasharray={`${segment.length.toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`}
                      strokeDashoffset={(-segment.offset).toFixed(2)}
                    />
                  ))}
                </g>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="font-label text-label-sm text-light-on-surface-variant">Total</span>
                <span className="font-headline text-title-lg text-light-on-surface tabular-nums">
                  {formatCurrency(totalCents)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col gap-gutter-md">
            {categories.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant">
                No spending yet for this month.
              </p>
            ) : (
              categories.map((category) => {
                const categoryCents = toCents(category.amount)
                const width = totalCents > 0 ? (categoryCents / totalCents) * 100 : 0
                return (
                  <div key={category.name} data-testid="category-bar" className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: category.color }}
                          aria-hidden="true"
                        />
                        <span className="font-label text-label-md text-light-on-surface">
                          {category.name}
                        </span>
                      </div>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {formatCurrency(categoryCents)} ({category.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
                      <div
                        data-testid="category-bar-fill"
                        className="h-full rounded-full"
                        style={{ width: `${width}%`, backgroundColor: category.color }}
                      />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </article>
    </section>
  )
}

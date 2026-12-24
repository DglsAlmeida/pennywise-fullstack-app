import type { SummaryDto } from '../../api/types'
import { formatCurrency, formatMonthName, percentHalfUp, toCents } from '../../lib/format'

type SummaryCardsProps = {
  summary: SummaryDto
}

export const SummaryCards = ({ summary }: SummaryCardsProps) => {
  const totalCents = toCents(summary.totalSpent)
  const budgetCents = toCents(summary.budget)
  const remainingCents = toCents(summary.remaining)
  const overBudget = remainingCents < 0
  const percent = percentHalfUp(totalCents, budgetCents)
  const progressWidth = overBudget ? 100 : Math.min(100, percent)
  const monthName = formatMonthName(summary.month)

  const topCategory = summary.topCategory
  const topName = topCategory ? topCategory.name : '—'
  const topMeta = topCategory
    ? `${formatCurrency(toCents(topCategory.amount))} · ${topCategory.percentage}% of total spend`
    : '$0.00 · 0% of total spend'

  return (
    <section
      aria-label="Monthly budget summary"
      className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch"
    >
      <article className="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
        <header className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">Total spent</span>
          <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
            payments
          </span>
        </header>
        <div className="flex flex-col gap-gutter-xs">
          <p className="font-headline text-display-lg text-light-on-surface tabular-nums">
            {formatCurrency(totalCents)}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {summary.transactionCount}{' '}
            {summary.transactionCount === 1 ? 'transaction' : 'transactions'} in {monthName}
          </p>
        </div>
      </article>

      <article className="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
        <header className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">Remaining budget</span>
          <span className="material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">
            savings
          </span>
        </header>
        <div className="flex flex-col gap-gutter-sm">
          <p className="font-headline text-display-lg text-light-on-surface tabular-nums">
            {formatCurrency(remainingCents)}
          </p>
          <div className="flex flex-col gap-gutter-xs">
            <div
              role="progressbar"
              aria-label="Budget used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, percent)}
              className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden"
            >
              <div
                data-testid="budget-progress"
                className={`h-full rounded-full transition-colors ${
                  overBudget ? 'bg-light-error' : 'bg-light-secondary'
                }`}
                style={{ width: `${progressWidth}%` }}
              />
            </div>
            <p
              className={`font-body text-body-sm ${
                overBudget ? 'text-light-error' : 'text-light-secondary'
              }`}
            >
              {percent}% of {formatCurrency(budgetCents)} monthly cap
            </p>
          </div>
        </div>
      </article>

      <article className="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
        <header className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">Top category</span>
          <span className="material-symbols-outlined text-[18px] text-light-tertiary" aria-hidden="true">
            donut_small
          </span>
        </header>
        <div className="flex flex-col gap-gutter-xs">
          <p className="font-headline text-headline-lg text-light-on-surface">{topName}</p>
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">{topMeta}</p>
        </div>
      </article>
    </section>
  )
}

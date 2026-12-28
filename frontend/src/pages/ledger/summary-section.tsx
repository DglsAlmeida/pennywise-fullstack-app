import { memo } from 'react'
import { useSummary } from '../../features/expenses/queries'
import { CategoryChart } from '../../components/category-chart'
import { SummaryCards } from '../../components/summary-cards'

type SummarySectionProps = {
  month: string
}

export const SummarySection = memo(({ month }: SummarySectionProps) => {
  const summary = useSummary(month)

  if (summary.data) {
    return (
      <>
        <SummaryCards summary={summary.data} />
        <CategoryChart summary={summary.data} />
      </>
    )
  }

  if (summary.isLoading) {
    return (
      <p className="font-body text-body-md text-light-on-surface-variant">
        Loading summary...
      </p>
    )
  }

  return null
})

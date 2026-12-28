import { memo } from 'react'
import type { SummaryDto } from '../../api/types'
import { CategoryChart } from '../../components/category-chart'
import { SummaryCards } from '../../components/summary-cards'

type SummarySectionProps = {
  summary?: SummaryDto
  isLoading: boolean
}

export const SummarySection = memo(({ summary, isLoading }: SummarySectionProps) => {
  if (summary) {
    return (
      <>
        <SummaryCards summary={summary} />
        <CategoryChart summary={summary} />
      </>
    )
  }

  if (isLoading) {
    return (
      <p className="font-body text-body-md text-light-on-surface-variant">
        Loading summary...
      </p>
    )
  }

  return null
})

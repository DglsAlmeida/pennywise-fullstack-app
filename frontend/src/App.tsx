import { useMemo } from 'react'
import { useExpenses, useSummary } from './api/queries'
import { CategoryChart } from './components/CategoryChart'
import { ExpenseTable } from './components/ExpenseTable'
import { Header } from './components/Header'
import { SummaryCards } from './components/SummaryCards'
import { monthKeyLocal } from './lib/format'

function App() {
  const month = useMemo(() => monthKeyLocal(new Date()), [])
  const summary = useSummary(month)
  const expenses = useExpenses(month)

  return (
    <div className="min-h-screen flex flex-col">
      <div className="w-full max-w-6xl mx-auto px-page-margin py-section flex flex-col gap-section">
        <Header month={month} />

        <main className="flex flex-col gap-section">
          {summary.data ? (
            <>
              <SummaryCards summary={summary.data} />
              <CategoryChart summary={summary.data} />
            </>
          ) : summary.isLoading ? (
            <p role="status" className="font-body text-body-md text-light-on-surface-variant">
              Loading summary...
            </p>
          ) : null}

          <section aria-label="Expense transactions" className="flex flex-col gap-gutter-md">
            {expenses.data ? (
              <ExpenseTable expenses={expenses.data} />
            ) : expenses.isLoading ? (
              <p role="status" className="font-body text-body-md text-light-on-surface-variant">
                Loading expenses...
              </p>
            ) : null}
          </section>
        </main>
      </div>
    </div>
  )
}

export default App

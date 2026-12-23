import { useMemo, useState } from 'react'
import { ApiError } from './api/client'
import { useCategories, useCreateExpense, useExpenses, useSummary } from './api/queries'
import type { ExpenseDto } from './api/types'
import { CategoryChart } from './components/CategoryChart'
import { ExpenseForm } from './components/ExpenseForm'
import { ExpenseTable } from './components/ExpenseTable'
import { Header } from './components/Header'
import { SummaryCards } from './components/SummaryCards'
import { monthKeyLocal } from './lib/format'
import type { CategoryName, ExpenseFormValues } from './lib/validation'

function App() {
  const month = useMemo(() => monthKeyLocal(new Date()), [])
  const summary = useSummary(month)
  const expenses = useExpenses(month)
  const categories = useCategories()
  const createExpense = useCreateExpense(month)

  const [formOpen, setFormOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<ExpenseDto | null>(null)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})

  const openCreateForm = () => {
    setEditingExpense(null)
    setServerErrors({})
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingExpense(null)
    setServerErrors({})
  }

  const handleCreate = async (values: ExpenseFormValues) => {
    setServerErrors({})
    try {
      await createExpense.mutateAsync({
        description: values.description.trim(),
        category: values.category,
        date: values.date,
        amount: Number(values.amount),
      })
      closeForm()
    } catch (error) {
      if (error instanceof ApiError && error.errors) {
        setServerErrors(
          Object.fromEntries(
            Object.entries(error.errors).map(([field, messages]) => [field, messages[0] ?? '']),
          ),
        )
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="w-full max-w-6xl mx-auto px-page-margin py-section flex flex-col gap-section">
        <Header month={month} expanded={formOpen} onAdd={openCreateForm} />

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

          {formOpen ? (
            <ExpenseForm
              key={editingExpense ? editingExpense.id : 'create'}
              mode={editingExpense ? 'edit' : 'create'}
              month={month}
              categories={categories.data ?? []}
              initialValue={
                editingExpense
                  ? {
                      description: editingExpense.description,
                      category: editingExpense.category as CategoryName,
                      date: editingExpense.date,
                      amount: editingExpense.amount.toFixed(2),
                    }
                  : undefined
              }
              submitting={createExpense.isPending}
              serverErrors={serverErrors}
              onSubmit={handleCreate}
              onCancel={closeForm}
            />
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

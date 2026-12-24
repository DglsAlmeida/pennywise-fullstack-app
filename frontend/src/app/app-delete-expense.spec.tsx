import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import App from './index'

type Row = {
  id: number
  description: string
  category: string
  date: string
  amount: number
}

const seedRows: Row[] = [
  { id: 1, description: "Trader Joe's Market", category: 'Groceries', date: '2026-12-22', amount: 84.2 },
  { id: 2, description: 'Oakwood Apartment Rent', category: 'Housing', date: '2026-12-01', amount: 1250 },
]

const categoryColors: Record<string, string> = {
  Housing: '#7B4400',
  Groceries: '#37675A',
  Dining: '#005878',
  Transit: '#857466',
  Utilities: '#C88138',
}

const categories = ['Housing', 'Groceries', 'Dining', 'Transit', 'Utilities'].map((name) => ({
  name,
  color: categoryColors[name],
}))

let rows: Row[] = []
let expensesGetCount = 0
let deleteRequests: number[] = []
let putRequests: { id: number; body: unknown }[] = []
let deleteShould404 = false
let putShould404 = false

const computeSummary = () => {
  const total = rows.reduce((sum, row) => sum + row.amount, 0)
  const totalsByCategory = new Map<string, number>()
  for (const row of rows) {
    totalsByCategory.set(row.category, (totalsByCategory.get(row.category) ?? 0) + row.amount)
  }
  const categoryRows = [...totalsByCategory.entries()]
    .map(([name, amount]) => ({
      name,
      color: categoryColors[name],
      amount,
      percentage: total > 0 ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name))
  const top = categoryRows[0]
  return {
    month: '2026-12',
    totalSpent: total,
    transactionCount: rows.length,
    budget: 3000,
    remaining: 3000 - total,
    topCategory: top ? { name: top.name, amount: top.amount, percentage: top.percentage } : null,
    categories: categoryRows,
  }
}

const server = setupServer(
  http.get('http://localhost:5080/api/categories', () => HttpResponse.json(categories)),
  http.get('http://localhost:5080/api/expenses/summary', () => HttpResponse.json(computeSummary())),
  http.get('http://localhost:5080/api/expenses', () => {
    expensesGetCount += 1
    return HttpResponse.json(rows)
  }),
  http.put('http://localhost:5080/api/expenses/:id', async ({ params, request }) => {
    const id = Number(params.id)
    const body = (await request.json()) as Omit<Row, 'id'>
    putRequests.push({ id, body })
    if (putShould404) {
      rows = rows.filter((row) => row.id !== id)
      return HttpResponse.json(
        { status: 404, title: 'Expense not found', detail: `Expense ${id} was not found` },
        { status: 404 },
      )
    }
    const updated: Row = { id, ...body }
    rows = rows.map((row) => (row.id === id ? updated : row))
    return HttpResponse.json(updated)
  }),
  http.delete('http://localhost:5080/api/expenses/:id', ({ params }) => {
    const id = Number(params.id)
    deleteRequests.push(id)
    if (deleteShould404) {
      rows = rows.filter((row) => row.id !== id)
      return HttpResponse.json(
        { status: 404, title: 'Expense not found', detail: `Expense ${id} was not found` },
        { status: 404 },
      )
    }
    rows = rows.filter((row) => row.id !== id)
    return new HttpResponse(null, { status: 204 })
  }),
)

beforeAll(() => server.listen())
beforeEach(() => {
  rows = [...seedRows]
  expensesGetCount = 0
  deleteRequests = []
  putRequests = []
  deleteShould404 = false
  putShould404 = false
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const renderApp = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
}

const rowFor = (description: string) => {
  return screen.getByText(description).closest('tr')!
}

describe('Delete with inline confirmation', () => {
  it('PW-16 lists Date, Description, Category, Amount, and Actions columns with rows newest first', async () => {
    renderApp()
    await screen.findByText("Trader Joe's Market")

    const table = screen.getByRole('table')
    const headers = within(table).getAllByRole('columnheader')
    expect(headers).toHaveLength(5)
    expect(within(headers[0]).getByRole('button', { name: 'Date' })).toBeInTheDocument()
    expect(headers[1]).toHaveTextContent('Description')
    expect(headers[2]).toHaveTextContent('Category')
    expect(within(headers[3]).getByRole('button', { name: 'Amount' })).toBeInTheDocument()
    expect(headers[4]).toHaveTextContent('Actions')

    const dataRows = within(table).getAllByRole('row').slice(1)
    expect(dataRows).toHaveLength(2)
    expect(within(dataRows[0]).getByText("Trader Joe's Market")).toBeInTheDocument()
    expect(within(dataRows[0]).getByText('Dec 22, 2026')).toBeInTheDocument()
    expect(within(dataRows[0]).getByText('$84.20')).toBeInTheDocument()
    expect(within(dataRows[1]).getByText('Oakwood Apartment Rent')).toBeInTheDocument()
    expect(within(dataRows[1]).getByText('Dec 1, 2026')).toBeInTheDocument()
    expect(within(dataRows[1]).getByText('$1,250.00')).toBeInTheDocument()
  })

  it('PW-26 swaps a row delete icon for Confirm and Cancel controls', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    await user.click(screen.getByRole('button', { name: "Delete Trader Joe's Market" }))

    const targetRow = rowFor("Trader Joe's Market")
    expect(within(targetRow).getByRole('button', { name: 'Confirm' })).toBeInTheDocument()
    expect(within(targetRow).getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(
      within(targetRow).queryByRole('button', { name: "Edit Trader Joe's Market" }),
    ).not.toBeInTheDocument()
    expect(
      within(targetRow).queryByRole('button', { name: "Delete Trader Joe's Market" }),
    ).not.toBeInTheDocument()

    const otherRow = rowFor('Oakwood Apartment Rent')
    expect(
      within(otherRow).getByRole('button', { name: 'Edit Oakwood Apartment Rent' }),
    ).toBeInTheDocument()
    expect(
      within(otherRow).getByRole('button', { name: 'Delete Oakwood Apartment Rent' }),
    ).toBeInTheDocument()
    expect(deleteRequests).toHaveLength(0)
  })

  it('PW-27 Confirm deletes the expense and refreshes the table, cards, and chart', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    await user.click(screen.getByRole('button', { name: "Delete Trader Joe's Market" }))
    await user.click(within(rowFor("Trader Joe's Market")).getByRole('button', { name: 'Confirm' }))

    await waitFor(() => {
      expect(screen.queryByText("Trader Joe's Market")).not.toBeInTheDocument()
    })
    expect(deleteRequests).toEqual([1])
    expect(screen.getByText('Oakwood Apartment Rent')).toBeInTheDocument()

    const summary = screen.getByRole('region', { name: 'Monthly budget summary' })
    expect(await within(summary).findByText('$1,250.00')).toBeInTheDocument()
    expect(within(summary).getByText('1 transaction in December')).toBeInTheDocument()

    const chart = screen.getByRole('region', { name: 'Expense categories breakdown' })
    expect(await within(chart).findByText('1 category')).toBeInTheDocument()
    expect(within(chart).queryByText('Groceries')).not.toBeInTheDocument()
    expect(within(chart).getByText('Housing')).toBeInTheDocument()
  })

  it('PW-28 Cancel keeps the expense and restores the edit and delete icons', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")

    await user.click(screen.getByRole('button', { name: "Delete Trader Joe's Market" }))
    await user.click(within(rowFor("Trader Joe's Market")).getByRole('button', { name: 'Cancel' }))

    expect(deleteRequests).toHaveLength(0)
    expect(rows).toHaveLength(2)
    expect(screen.getByText("Trader Joe's Market")).toBeInTheDocument()
    const targetRow = rowFor("Trader Joe's Market")
    expect(
      within(targetRow).getByRole('button', { name: "Edit Trader Joe's Market" }),
    ).toBeInTheDocument()
    expect(
      within(targetRow).getByRole('button', { name: "Delete Trader Joe's Market" }),
    ).toBeInTheDocument()
    expect(within(targetRow).queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument()
  })

  it('PW-29 shows the error banner and reloads the month when an edit returns 404', async () => {
    putShould404 = true
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")
    expect(expensesGetCount).toBe(1)

    await user.click(screen.getByRole('button', { name: "Edit Trader Joe's Market" }))
    await user.click(screen.getByRole('button', { name: 'Save entry' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Expense 1 was not found')
    await waitFor(() => {
      expect(screen.queryByText("Trader Joe's Market")).not.toBeInTheDocument()
    })
    expect(expensesGetCount).toBeGreaterThanOrEqual(2)
    expect(screen.queryByRole('heading', { name: 'Edit expense' })).not.toBeInTheDocument()
    expect(putRequests).toHaveLength(1)
    expect(within(screen.getByRole('table')).getByText('Oakwood Apartment Rent')).toBeInTheDocument()
  })

  it('PW-29 shows the error banner and reloads the month when a delete returns 404', async () => {
    deleteShould404 = true
    const user = userEvent.setup()
    renderApp()
    await screen.findByText("Trader Joe's Market")
    expect(expensesGetCount).toBe(1)

    await user.click(screen.getByRole('button', { name: "Delete Trader Joe's Market" }))
    await user.click(within(rowFor("Trader Joe's Market")).getByRole('button', { name: 'Confirm' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Expense 1 was not found')
    await waitFor(() => {
      expect(screen.queryByText("Trader Joe's Market")).not.toBeInTheDocument()
    })
    expect(expensesGetCount).toBeGreaterThanOrEqual(2)
    expect(deleteRequests).toEqual([1])
    expect(within(screen.getByRole('table')).getByText('Oakwood Apartment Rent')).toBeInTheDocument()
  })
})

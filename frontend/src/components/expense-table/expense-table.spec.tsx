import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ExpenseDto } from '../../api/types'
import { ExpenseTable } from './index'

const expense: ExpenseDto = {
  id: 1,
  description: 'Coffee',
  category: 'Dining',
  date: '2026-12-22',
  amount: 12.5,
}

const renderTable = (overrides: Partial<Parameters<typeof ExpenseTable>[0]> = {}) => {
  const props: Parameters<typeof ExpenseTable>[0] = {
    expenses: [expense],
    sort: { field: 'date', direction: 'desc' },
    sortIndicated: true,
    onSort: vi.fn(),
    onEdit: vi.fn(),
    confirmingId: null,
    onDeleteRequest: vi.fn(),
    onConfirmDelete: vi.fn(),
    onCancelDelete: vi.fn(),
    ...overrides,
  }
  return { props, ...render(<ExpenseTable {...props} />) }
}

describe('ExpenseTable', () => {
  it('renders rows, sorts, edits, deletes, and shows the empty state', async () => {
    const user = userEvent.setup()
    const { props, rerender } = renderTable()

    expect(screen.getByText('Dec 22, 2026')).toBeInTheDocument()
    expect(screen.getByText('Coffee')).toBeInTheDocument()
    expect(screen.getByText('Dining')).toBeInTheDocument()
    expect(screen.getByText('$12.50')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Date' }))
    await user.click(screen.getByRole('button', { name: 'Amount' }))
    expect(props.onSort).toHaveBeenNthCalledWith(1, 'date')
    expect(props.onSort).toHaveBeenNthCalledWith(2, 'amount')

    await user.click(screen.getByRole('button', { name: 'Edit Coffee' }))
    expect(props.onEdit).toHaveBeenCalledWith(expense)
    await user.click(screen.getByRole('button', { name: 'Delete Coffee' }))
    expect(props.onDeleteRequest).toHaveBeenCalledWith(1)

    rerender(
      <ExpenseTable
        {...props}
        expenses={[]}
        emptyState={<p>No matching expenses</p>}
      />,
    )
    expect(screen.getByText('No matching expenses')).toBeInTheDocument()
  })

  it('confirms or cancels a pending delete', async () => {
    const user = userEvent.setup()
    const { props } = renderTable({ confirmingId: 1 })

    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(props.onConfirmDelete).toHaveBeenCalledWith(1)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(props.onCancelDelete).toHaveBeenCalledOnce()
  })
})

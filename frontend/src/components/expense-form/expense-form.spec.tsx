import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/client'
import type { CategoryDto } from '../../api/types'
import { dateKeyLocal } from '../../lib/format'
import { ExpenseForm } from './index'

const categories: CategoryDto[] = [
  { name: 'Housing', color: '#7B4400' },
  { name: 'Groceries', color: '#37675A' },
  { name: 'Dining', color: '#005878' },
]

describe('ExpenseForm', () => {
  it('renders create defaults and cancels', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(
      <ExpenseForm
        mode="create"
        month="2026-12"
        categories={categories}
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    )

    expect(screen.getByRole('heading', { name: 'New expense' })).toBeInTheDocument()
    expect(screen.getByLabelText('Category')).toHaveValue('Groceries')
    expect(screen.getByLabelText('Date')).toHaveValue(dateKeyLocal(new Date()))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('submits valid values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <ExpenseForm
        mode="create"
        month="2026-12"
        categories={categories}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Description'), 'Coffee')
    await user.selectOptions(screen.getByLabelText('Category'), 'Dining')
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-12-22' } })
    await user.type(screen.getByLabelText('Amount ($)'), '12.34')
    await user.click(screen.getByRole('button', { name: 'Save entry' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        description: 'Coffee',
        category: 'Dining',
        date: '2026-12-22',
        amount: 12.34,
      }),
    )
  })

  it('maps server field errors from a rejected submit onto the fields', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError(422, 'Validation failed', {
        description: ['Server rejected description'],
      }),
    )
    render(
      <ExpenseForm
        mode="create"
        month="2026-12"
        categories={categories}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Description'), 'Coffee')
    await user.type(screen.getByLabelText('Amount ($)'), '12.34')
    await user.click(screen.getByRole('button', { name: 'Save entry' }))

    expect(await screen.findByText('Server rejected description')).toBeInTheDocument()
    expect(screen.getByLabelText('Description')).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows validation errors and does not submit invalid values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <ExpenseForm
        mode="create"
        month="2026-12"
        categories={categories}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save entry' }))

    expect(await screen.findByText('Description must be 1 to 120 characters')).toBeInTheDocument()
    expect(
      screen.getByText('Amount must be between 0.01 and 1,000,000 with at most 2 decimals'),
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

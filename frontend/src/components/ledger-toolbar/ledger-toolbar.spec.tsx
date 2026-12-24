import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LedgerToolbar } from './index'

describe('LedgerToolbar', () => {
  it('shows category filters, reflects the active filter, and emits changes', async () => {
    const user = userEvent.setup()
    const onQueryChange = vi.fn()
    const onCategoryChange = vi.fn()
    render(
      <LedgerToolbar
        categories={['Housing', 'Groceries']}
        query="rent"
        category="Housing"
        onQueryChange={onQueryChange}
        onCategoryChange={onCategoryChange}
      />,
    )

    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Housing' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Groceries' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    await user.click(screen.getByRole('button', { name: 'Groceries' }))
    expect(onCategoryChange).toHaveBeenCalledWith('Groceries')

    const search = screen.getByRole('searchbox', { name: 'Search expenses' })
    expect(search).toHaveValue('rent')
    fireEvent.change(search, { target: { value: 'coffee' } })
    expect(onQueryChange).toHaveBeenCalledWith('coffee')
  })
})

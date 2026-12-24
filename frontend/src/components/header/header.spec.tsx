import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Header } from './index'

describe('Header', () => {
  it('renders the brand, month, and handles adding an expense', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<Header month="2026-12" onAdd={onAdd} />)

    expect(screen.getByRole('heading', { name: 'Pennywise' })).toBeInTheDocument()
    expect(screen.getByText('December 2026 · Personal Expense Ledger')).toBeInTheDocument()

    const addButton = screen.getByRole('button', { name: 'Add expense' })
    expect(addButton).toHaveAttribute('aria-expanded', 'false')
    await user.click(addButton)
    expect(onAdd).toHaveBeenCalledOnce()
  })

  it('reflects the expanded form state', () => {
    render(<Header month="2026-12" expanded />)

    expect(screen.getByRole('button', { name: 'Add expense' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })
})

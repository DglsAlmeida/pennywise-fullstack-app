import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EmptyState } from './index'

describe('EmptyState', () => {
  it('explains the empty result and clears the filters', async () => {
    const user = userEvent.setup()
    const onClear = vi.fn()
    render(<EmptyState onClear={onClear} />)

    expect(screen.getByText('No matching expenses')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(onClear).toHaveBeenCalledOnce()
  })
})

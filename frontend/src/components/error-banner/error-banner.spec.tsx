import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBanner } from './index'

describe('ErrorBanner', () => {
  it('shows the error message and retries', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<ErrorBanner message="Could not load expenses" onRetry={onRetry} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load expenses')
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})

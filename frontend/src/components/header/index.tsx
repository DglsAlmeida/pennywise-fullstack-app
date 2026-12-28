import { memo } from 'react'
import { formatMonth } from '../../lib/format'

type HeaderProps = {
  month: string
  expanded?: boolean
  onAdd?: () => void
}

export const Header = memo(({ month, expanded = false, onAdd }: HeaderProps) => {
  return (
    <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
      <div className="flex items-center gap-gutter-md">
        <div className="w-10 h-10 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            account_balance_wallet
          </span>
        </div>
        <div className="flex flex-col">
          <h1 className="font-headline text-headline-lg text-light-on-surface">Pennywise</h1>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {formatMonth(month)} · Personal Expense Ledger
          </p>
        </div>
      </div>

      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          onClick={onAdd}
          aria-expanded={expanded}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>Add expense</span>
        </button>
      </div>
    </header>
  )
})

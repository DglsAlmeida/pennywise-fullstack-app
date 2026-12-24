type LedgerToolbarProps = {
  categories: string[]
  query: string
  category: string
  onQueryChange: (query: string) => void
  onCategoryChange: (category: string) => void
}

export const LedgerToolbar = ({
  categories,
  query,
  category,
  onQueryChange,
  onCategoryChange,
}: LedgerToolbarProps) => {
  const chips = ['All', ...categories]

  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md">
      <div
        role="group"
        aria-label="Filter by category"
        className="flex flex-wrap items-center gap-gutter-sm"
      >
        {chips.map((chip) => {
          const active = chip === category
          return (
            <button
              key={chip}
              type="button"
              aria-pressed={active}
              onClick={() => onCategoryChange(chip)}
              className={
                active
                  ? 'inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary'
                  : 'inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface font-label text-label-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary'
              }
            >
              <span>{chip}</span>
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-gutter-sm">
        <label className="relative flex items-center w-full sm:w-72">
          <span className="sr-only">Search expenses</span>
          <span
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            aria-label="Search expenses"
            value={query}
            placeholder="Search merchant or note..."
            onChange={(event) => onQueryChange(event.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors"
          />
        </label>
      </div>
    </div>
  )
}

type EmptyStateProps = {
  onClear: () => void
}

export const EmptyState = ({ onClear }: EmptyStateProps) => {
  return (
    <div className="p-section flex flex-col items-center justify-center text-center gap-gutter-sm">
      <span className="material-symbols-outlined text-[28px] text-light-on-surface-variant" aria-hidden="true">
        receipt_long
      </span>
      <p className="font-headline text-title-lg text-light-on-surface">No matching expenses</p>
      <p className="font-body text-body-md text-light-on-surface-variant">
        No transactions match your current category or search query.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
      >
        Clear filters
      </button>
    </div>
  )
}

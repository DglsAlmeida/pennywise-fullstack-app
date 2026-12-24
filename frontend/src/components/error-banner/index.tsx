type ErrorBannerProps = {
  message: string
  onRetry: () => void
}

export const ErrorBanner = ({ message, onRetry }: ErrorBannerProps) => {
  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md p-gutter-md rounded-md bg-light-error-container border border-light-error text-light-on-error-container"
    >
      <div className="flex items-center gap-gutter-sm">
        <span className="material-symbols-outlined text-[20px] text-light-error" aria-hidden="true">
          error
        </span>
        <p className="font-body text-body-md">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center px-gutter-md py-2 rounded-md bg-light-surface-container-lowest text-light-on-error-container border border-light-error font-label text-label-md hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary shrink-0"
      >
        Retry
      </button>
    </div>
  )
}

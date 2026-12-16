import Button from './Button'

// A centred white panel for a page's empty or error state.
export function Message({ children }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-card bg-surface p-8 text-center shadow-card">
      {children}
    </div>
  )
}

// A failed load: says what didn't load and offers a retry.
export function LoadError({ what, onRetry }) {
  return (
    <Message>
      <p>Something went wrong loading {what}.</p>
      <Button size="sm" onClick={onRetry} className="px-6">
        Try again
      </Button>
    </Message>
  )
}

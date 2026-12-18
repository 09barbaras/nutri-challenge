import { CARD } from './styles'

// The same box with grey blocks: for loading and empty carousel slots.
function RequestCardSkeleton() {
  return (
    <div data-testid="request-skeleton" aria-hidden="true" className={CARD}>
      <div className="flex flex-1 gap-3 p-4">
        <div className="size-12 shrink-0 rounded-full bg-skeleton" />
        <div className="flex flex-1 flex-col gap-2 pt-1">
          <div className="h-4 w-3/4 rounded-card bg-skeleton" />
          <div className="h-3 w-1/2 rounded-card bg-skeleton" />
          <div className="mt-2 h-3 w-2/3 rounded-card bg-skeleton" />
          <div className="h-3 w-1/3 rounded-card bg-skeleton" />
        </div>
      </div>
      <div className="flex h-10 items-center justify-center border-t border-border">
        <div className="h-3 w-24 rounded-card bg-skeleton" />
      </div>
    </div>
  )
}

export default RequestCardSkeleton

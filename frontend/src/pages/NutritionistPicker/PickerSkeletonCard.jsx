import { CARD } from './styles'

// A picker card's box with grey blocks, shown while the list loads.
function PickerSkeletonCard() {
  return (
    <div data-testid="skeleton-card" className={CARD}>
      <div className="size-14 rounded-full bg-skeleton" />
      <div className="h-4 w-32 rounded-card bg-skeleton" />
      <div className="h-3 w-20 rounded-card bg-skeleton" />
      <div className="h-5 w-24 rounded-full bg-skeleton" />
    </div>
  )
}

export default PickerSkeletonCard

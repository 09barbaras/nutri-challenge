import RequestCardSkeleton from './RequestCardSkeleton'

// Skeletons fill the slots a short page leaves; on mobile, where the
// cards stack, they're hidden.
function RequestFiller({ count }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={`filler-${index}`} className="hidden sm:grid">
      <RequestCardSkeleton />
    </div>
  ))
}

export default RequestFiller

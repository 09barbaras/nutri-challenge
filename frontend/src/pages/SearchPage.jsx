import { useQuery } from '@tanstack/react-query'
import { getNutritionists } from '../api/client.js'
import NutritionistCard from '../components/NutritionistCard'

// Same box as NutritionistCard, with grey blocks where its content goes.
function SkeletonCard() {
  return (
    <div
      data-testid="skeleton-card"
      className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card md:flex-row md:items-start md:px-8"
    >
      <div className="flex flex-1 items-center gap-6">
        <div className="size-18 shrink-0 rounded-full bg-skeleton" />
        <div className="flex flex-col gap-2">
          <div className="h-5 w-40 rounded-card bg-skeleton" />
          <div className="h-3 w-28 rounded-card bg-skeleton" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="h-8 w-full rounded-card bg-skeleton md:w-56.5" />
        <div className="h-8 w-full rounded-card bg-skeleton md:w-56.5" />
      </div>
    </div>
  )
}

function Message({ children }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-card bg-surface p-8 text-center shadow-card">
      {children}
    </div>
  )
}

function Results() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['nutritionists'],
    queryFn: getNutritionists,
  })

  if (isPending) {
    return (
      <section
        aria-busy="true"
        aria-label="Loading nutritionists"
        className="flex flex-col gap-4"
      >
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </section>
    )
  }

  if (isError) {
    return (
      <Message>
        <p>Something went wrong loading nutritionists.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="h-8 rounded-card bg-accent-500 px-6 text-sm text-white"
        >
          Try again
        </button>
      </Message>
    )
  }

  if (data.nutritionists.length === 0) {
    return (
      <Message>
        <p>No nutritionists found</p>
      </Message>
    )
  }

  return (
    <ul className="flex flex-col gap-4">
      {data.nutritionists.map((nutritionist) => (
        <li key={nutritionist.id}>
          <NutritionistCard nutritionist={nutritionist} />
        </li>
      ))}
    </ul>
  )
}

// The green band holds the search controls (name in F1.6, location in
// F1.8, crosshair in F1.9); it sits at its final height until then.
function SearchPage() {
  return (
    <>
      <div data-testid="search-band" className="h-30.5 bg-brand-600" />
      <div className="mx-auto max-w-page px-4 py-6">
        <Results />
      </div>
    </>
  )
}

export default SearchPage

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Navigate, useSearchParams } from 'react-router'
import { getNutritionists } from '../api/client.js'
import NutritionistCard from '../components/NutritionistCard'
import Pagination from '../components/Pagination'
import SearchBar from '../components/SearchBar'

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

function Results({ q, page, hrefFor }) {
  // keepPreviousData: during a new search the old results stay (dimmed)
  // instead of falling back to the skeletons.
  const { data, isPending, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ['nutritionists', { q, page }],
    queryFn: () => getNutritionists({ q, page }),
    placeholderData: keepPreviousData,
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

  // A ?page= past the last page (an old link, fewer results now) goes
  // to page 1 instead of an empty list.
  if (data.meta.page > data.meta.pages) {
    return <Navigate to={hrefFor(1)} replace />
  }

  if (data.nutritionists.length === 0) {
    return (
      <Message>
        <p>No nutritionists found</p>
        {q && (
          <p className="text-sm text-ink-muted">Try another name or service.</p>
        )}
      </Message>
    )
  }

  return (
    <div
      aria-busy={isPlaceholderData}
      className={
        isPlaceholderData ? 'opacity-50 transition-opacity' : undefined
      }
    >
      <ul className="flex flex-col gap-4">
        {data.nutritionists.map((nutritionist) => (
          // The key holds the first service too: when a new search puts
          // another service first, the card starts over on it instead of
          // keeping the service picked before.
          <li key={`${nutritionist.id}-${nutritionist.services[0]?.id}`}>
            <NutritionistCard nutritionist={nutritionist} />
          </li>
        ))}
      </ul>
      <div className="mt-8">
        <Pagination
          page={data.meta.page}
          pages={data.meta.pages}
          series={data.meta.series}
          hrefFor={hrefFor}
        />
      </div>
    </div>
  )
}

// ?page= as a page number; missing or invalid means 1.
function pageFrom(searchParams) {
  const page = Number.parseInt(searchParams.get('page'), 10)
  return page >= 1 ? page : 1
}

// The green band holds the search controls (name in F1.6, location in
// F1.8, crosshair in F1.9). The term lives in ?q= and the page in
// ?page=, so reload and the back button keep both.
function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const page = pageFrom(searchParams)

  // A new search starts again at page 1 (no ?page=).
  function search(term) {
    setSearchParams(term ? { q: term } : {})
  }

  // The current search at another page; page 1 leaves ?page= out.
  function hrefFor(target) {
    const params = new URLSearchParams(searchParams)
    if (target > 1) params.set('page', target)
    else params.delete('page')
    return { search: params.size ? `?${params}` : '' }
  }

  return (
    <>
      <div
        data-testid="search-band"
        className="flex min-h-30.5 items-center bg-brand-600 py-6"
      >
        <div className="mx-auto w-full max-w-page px-4">
          {/* key: a new ?q= (e.g. the back button) resets the input to it */}
          <SearchBar key={q} term={q} onSearch={search} />
        </div>
      </div>
      <div className="mx-auto max-w-page px-4 py-6">
        <Results q={q} page={page} hrefFor={hrefFor} />
      </div>
    </>
  )
}

export default SearchPage

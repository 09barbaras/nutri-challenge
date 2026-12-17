import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Navigate, useSearchParams } from 'react-router'
import { getNutritionists } from '../api/client.js'
import NutritionistCard from '../components/NutritionistCard'
import { LoadError, Message } from '../components/Message'
import Pagination from '../components/Pagination'
import OriginBanner from '../components/OriginBanner'
import SearchBar from '../components/SearchBar'
import { pageFrom, queryString, withPage } from '../utils/pageParam'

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

function Results({ q, location, lat, lng, page, hrefFor }) {
  // keepPreviousData: during a new search the old results stay (dimmed)
  // instead of falling back to the skeletons.
  const { data, isPending, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ['nutritionists', { q, location, lat, lng, page }],
    queryFn: () => getNutritionists({ q, location, lat, lng, page }),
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
    return <LoadError what="nutritionists" onRetry={() => refetch()} />
  }

  // A ?page= past the last page (an old link, fewer results now) goes
  // to page 1 instead of an empty list.
  if (data.meta.page > data.meta.pages) {
    return <Navigate to={hrefFor(1)} replace />
  }

  // The banner (a typed location not found) sits above either outcome.
  // While a new search loads, the old results stay, dimmed.
  return (
    <div
      aria-busy={isPlaceholderData}
      className={
        isPlaceholderData ? 'opacity-50 transition-opacity' : undefined
      }
    >
      <OriginBanner origin={data.meta.origin} />
      {data.nutritionists.length === 0 ? (
        <Message>
          <p>No nutritionists found</p>
          {q && (
            <p className="text-sm text-ink-muted">
              Try another name or service.
            </p>
          )}
        </Message>
      ) : (
        <>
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
        </>
      )}
    </div>
  )
}

// The green band holds the search controls (name, location, crosshair).
// The term lives in ?q=, the location in ?location= (or the position in
// ?lat=&lng=) and the page in ?page=, so reload and the back button
// keep them.
function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const location = searchParams.get('location') ?? ''
  const lat = searchParams.get('lat') ?? ''
  const lng = searchParams.get('lng') ?? ''
  const page = pageFrom(searchParams)

  // A new search starts again at page 1 (no ?page=); blanks stay out
  // of the URL.
  function search({ q: term, location: place, lat: y, lng: x }) {
    setSearchParams({
      ...(term && { q: term }),
      ...(place && { location: place }),
      ...(y != null && x != null && { lat: y, lng: x }),
    })
  }

  // The current search at another page; page 1 leaves ?page= out.
  function hrefFor(target) {
    return { search: queryString(withPage(searchParams, target)) }
  }

  return (
    <>
      <div
        data-testid="search-band"
        className="flex min-h-30.5 items-center bg-brand-600 py-6"
      >
        <div className="mx-auto w-full max-w-page px-4">
          {/* key: a new search in the URL (e.g. the back button) resets
              the inputs to it */}
          <SearchBar
            key={`${q}\n${location}\n${lat},${lng}`}
            term={q}
            location={location}
            position={lat && lng ? { lat, lng } : null}
            onSearch={search}
          />
        </div>
      </div>
      <div className="mx-auto max-w-page px-4 py-6">
        <Results
          q={q}
          location={location}
          lat={lat}
          lng={lng}
          page={page}
          hrefFor={hrefFor}
        />
      </div>
    </>
  )
}

export default SearchPage

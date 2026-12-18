import { useSearchParams } from 'react-router'
import usePageParam from '../../hooks/usePageParam'
import { searchFrom, toSearchParams } from '../../utils/searchParams'
import SearchBar from './SearchBar'
import SearchResults from './SearchResults'

// The green band holds the search controls (name, location, crosshair).
// The term lives in ?q=, the location in ?location= (or the position in
// ?lat=&lng=) and the page in ?page=, so reload and the back button
// keep them.
function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const current = searchFrom(searchParams)
  // The page itself comes in `current` (searchFrom), with the rest of the
  // search the API gets; the hook gives the links to other pages.
  const { hrefFor } = usePageParam()

  // A new search starts again at page 1; blanks stay out of the URL.
  function search(next) {
    setSearchParams(toSearchParams(next))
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
            key={JSON.stringify(toSearchParams(current))}
            term={current.q}
            location={current.location}
            position={current.position}
            onSearch={search}
          />
        </div>
      </div>
      <div className="mx-auto max-w-page px-4 py-6">
        <SearchResults search={current} hrefFor={hrefFor} />
      </div>
    </>
  )
}

export default SearchPage

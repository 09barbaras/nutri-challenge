import { useState } from 'react'
import { MapPin } from 'lucide-react'
import Button from './Button'

const inputClass =
  'h-11 w-full min-w-0 rounded-card bg-surface px-5 text-sm text-ink shadow-control placeholder:text-placeholder'

// The controls in the green band: name or service, and location (a
// city or town; blank means Braga). Searches only on Enter or the
// Search button, never while typing. The pin on the right becomes the
// "use my location" crosshair in F5.3.
function SearchBar({ term = '', location = '', onSearch }) {
  const [value, setValue] = useState(term)
  const [place, setPlace] = useState(location)

  function handleSubmit(event) {
    event.preventDefault()
    onSearch({ q: value.trim(), location: place.trim() })
  }

  return (
    <search>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 md:flex-row md:gap-4"
      >
        <input
          type="search"
          aria-label="Name or service"
          placeholder="Name, service…"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={`${inputClass} md:flex-1`}
        />
        <div className="relative md:flex-1">
          <MapPin
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-brand-text"
          />
          <input
            type="search"
            aria-label="Location"
            placeholder="Location"
            value={place}
            onChange={(event) => setPlace(event.target.value)}
            className={`${inputClass} pr-10`}
          />
        </div>
        <Button type="submit" className="px-6 shadow-control md:w-34">
          Search
        </Button>
      </form>
    </search>
  )
}

export default SearchBar

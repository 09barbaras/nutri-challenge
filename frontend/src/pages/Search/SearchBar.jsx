import { LocateFixed } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Button from '../../components/ui/Button'
import editedPlace from '../../utils/editedPlace'

const inputClass =
  'h-11 w-full min-w-0 rounded-card bg-surface px-5 text-sm text-ink shadow-control placeholder:text-placeholder'

// The crosshair's messages, kept as keys so a language switch also
// switches a message already shown.
const BLOCKED = 'search.locationBlocked'
const UNAVAILABLE = 'search.locationUnavailable'

// ~11 m: precise enough to sort by, without a home address in the URL.
function round(degrees) {
  return Math.round(degrees * 10_000) / 10_000
}

// The controls in the green band: name or service, and location (blank
// means Braga). Searches only on Enter, the Search button or the
// crosshair, never while typing.
//
// The crosshair asks the browser for the patient's position (the browser
// asks them for permission the first time) and searches from it; the
// field then shows "Current location" until they type a place.
function SearchBar({ term = '', location = '', position = null, onSearch }) {
  const { t } = useTranslation()
  const [value, setValue] = useState(term)
  const [place, setPlace] = useState(location)
  const [here, setHere] = useState(position)
  const [locating, setLocating] = useState(false)
  const [message, setMessage] = useState('')

  function search(where) {
    setMessage('')
    onSearch({ q: value.trim(), ...where })
  }

  function handleSubmit(event) {
    event.preventDefault()
    search(here ? { position: here } : { location: place.trim() })
  }

  // Typing replaces the position with a place; an edit to the "Current
  // location" label keeps only what was typed.
  function handleLocationChange(event) {
    const { value: next } = event.target
    const { inputType } = event.nativeEvent
    const label = t('search.currentLocation')
    setPlace(here ? editedPlace(label, next, inputType) : next)
    setHere(null)
  }

  function locate() {
    if (!navigator.geolocation) {
      setMessage(UNAVAILABLE)
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        const found = { lat: round(latitude), lng: round(longitude) }
        setLocating(false)
        // Shown here too: the same position as before doesn't change the
        // URL, so the page wouldn't reset the bar.
        setHere(found)
        search({ position: found })
      },
      // 1 is PERMISSION_DENIED; the others are unavailable or a timeout.
      ({ code }) => {
        setLocating(false)
        setMessage(code === 1 ? BLOCKED : UNAVAILABLE)
      },
      { timeout: 8000 },
    )
  }

  return (
    <search>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 md:flex-row md:gap-4"
      >
        <input
          type="search"
          aria-label={t('search.nameLabel')}
          placeholder={t('search.namePlaceholder')}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={`${inputClass} md:flex-1`}
        />
        <div className="md:flex-1">
          <div className="relative">
            <input
              type="search"
              aria-label={t('search.locationLabel')}
              placeholder={t('search.locationPlaceholder')}
              value={here ? t('search.currentLocation') : place}
              onChange={handleLocationChange}
              className={`${inputClass} pr-12`}
            />
            <button
              type="button"
              aria-label={t('search.useMyLocation')}
              title={t('search.useMyLocation')}
              onClick={locate}
              disabled={locating}
              className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-card text-brand-text hover:bg-brand-tint disabled:cursor-wait disabled:opacity-50"
            >
              <LocateFixed aria-hidden="true" className="size-4" />
            </button>
          </div>
          {/* <output>: a status region. Always there, so screen readers
              announce each new message. */}
          <output className="mt-1 block text-xs text-surface empty:mt-0">
            {message && t(message)}
          </output>
        </div>
        <Button type="submit" className="px-6 shadow-control md:w-34">
          {t('search.submit')}
        </Button>
      </form>
    </search>
  )
}

export default SearchBar

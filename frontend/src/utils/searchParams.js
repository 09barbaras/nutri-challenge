import { pageFrom } from './pageParam'

// The search page's URL, as one object: { q, location, position, page }.
// position is the crosshair's { lat, lng } in numbers, or null; the API
// ignores invalid coordinates (Braga), so the page does too.

function coordinate(value, limit) {
  const number = value ? Number(value) : NaN
  return Number.isFinite(number) && Math.abs(number) <= limit ? number : null
}

function positionFrom(searchParams) {
  const lat = coordinate(searchParams.get('lat'), 90)
  const lng = coordinate(searchParams.get('lng'), 180)
  return lat === null || lng === null ? null : { lat, lng }
}

export function searchFrom(searchParams) {
  return {
    q: searchParams.get('q') ?? '',
    location: searchParams.get('location') ?? '',
    position: positionFrom(searchParams),
    page: pageFrom(searchParams),
  }
}

// A new search for setSearchParams: blanks stay out, and so does page
// (a new search starts at page 1).
export function toSearchParams({ q, location, position }) {
  return {
    ...(q && { q }),
    ...(location && { location }),
    ...(position && { lat: String(position.lat), lng: String(position.lng) }),
  }
}

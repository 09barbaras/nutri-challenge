import useLocale from '../../../i18n/useLocale'
import formatDistance from '../../../utils/formatDistance'

// The location's name leads when it has one; otherwise the address does.
// Searched from a location, the last line (the city) ends with the
// distance to it.
function LocationLines({ location, distanceKm }) {
  const locale = useLocale()
  const [first, ...rest] = [
    location.name,
    location.address,
    location.city,
  ].filter(Boolean)

  return (
    <>
      <p className="font-semibold text-brand-text">{first}</p>
      {rest.map((line, index) => (
        <p key={index} className="mt-2 text-ink">
          {line}
          {index === rest.length - 1 && distanceKm != null && (
            <span className="text-ink-muted">
              {' · '}
              {formatDistance(distanceKm, locale)}
            </span>
          )}
        </p>
      ))}
    </>
  )
}

export default LocationLines

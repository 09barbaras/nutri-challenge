// The API sends distance_km (1 decimal), or null when searching from
// Braga by default. One decimal below 10 km, whole numbers from there.
// `locale` is the Intl locale (useLocale): "3.2 km" in en-GB, "3,2 km" in pt-PT.
function formatDistance(km, locale) {
  if (km == null) return ''

  const digits = Math.round(km * 10) / 10 < 10 ? 1 : 0
  const number = new Intl.NumberFormat(locale, {
    maximumFractionDigits: digits,
  }).format(km)
  return `${number} km`
}

export default formatDistance

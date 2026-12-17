// The API sends distance_km (1 decimal), or null when searching from
// Braga by default. One decimal below 10 km, whole numbers from there.
// English only until i18n (F6) picks the locale.
function formatDistance(km) {
  if (km == null) return ''

  const digits = Math.round(km * 10) / 10 < 10 ? 1 : 0
  const number = new Intl.NumberFormat('en', {
    maximumFractionDigits: digits,
  }).format(km)
  return `${number} km`
}

export default formatDistance

// The API sends integer cents plus an ISO currency code. English only
// until i18n (F4) picks the locale.
function formatPrice(cents, currency) {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).format(
    cents / 100,
  )
}

export default formatPrice

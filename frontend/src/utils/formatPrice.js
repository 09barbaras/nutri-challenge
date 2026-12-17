// The API sends integer cents plus an ISO currency code. `locale` is the
// Intl locale (useLocale): "€25.00" in en-GB, "25,00 €" in pt-PT.
function formatPrice(cents, currency, locale) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(
    cents / 100,
  )
}

export default formatPrice

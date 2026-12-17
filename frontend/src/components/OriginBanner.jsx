import { Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'

// Above the results when the patient typed a location the API couldn't
// find (meta.origin.fallback): the search used Braga instead. Nothing
// otherwise; the next search's response replaces it.
function OriginBanner({ origin }) {
  const { t } = useTranslation()
  if (!origin?.fallback) return null

  return (
    // <output>: a status region, announced by screen readers.
    <output className="mb-4 flex items-center gap-2 rounded-card bg-brand-tint px-5 py-3 text-sm text-brand-text">
      <Info aria-hidden="true" className="size-4 shrink-0" />
      <span>
        {t('search.notFound', { query: origin.query, place: origin.name })}
      </span>
    </output>
  )
}

export default OriginBanner

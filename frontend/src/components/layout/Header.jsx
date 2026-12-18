import { ArrowRight, Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'

// The 60px logo row of mockup 1 at ~1000px, on every page. The search band
// below it belongs to the search page. The professional link is for patients
// only, so the nutritionist pages (/nutritionists…) hide it.
function Header() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const onNutritionistPages = /^\/nutritionists(\/|$)/.test(pathname)

  return (
    <header className="bg-brand-500">
      <div className="mx-auto flex h-15 max-w-page items-center justify-between gap-4 px-4">
        <Link
          to="/"
          aria-label={t('header.home')}
          className="flex items-center gap-1.5 text-xl font-semibold text-white"
        >
          <Heart aria-hidden="true" className="size-6" fill="currentColor" />
          Nutri
        </Link>
        {!onNutritionistPages && (
          <Link
            to="/nutritionists"
            className="flex items-center gap-1.5 text-right text-[13px] text-white hover:underline"
          >
            {/* Below md the link wraps between its two sentences, never
                inside one. */}
            <span>
              <span className="block md:inline">
                {t('header.professional')}
              </span>{' '}
              <span className="whitespace-nowrap">{t('header.software')}</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </Link>
        )}
      </div>
    </header>
  )
}

export default Header

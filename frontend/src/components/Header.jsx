import { ArrowRight, Heart } from 'lucide-react'
import { Link, useLocation } from 'react-router'

// The 60px logo row of mockup 1 at ~1000px, on every page. The search band
// below it belongs to the search page. The professional link is for patients
// only, so the nutritionist pages (/nutritionists…) hide it.
function Header() {
  const { pathname } = useLocation()
  const onNutritionistPages = /^\/nutritionists(\/|$)/.test(pathname)

  return (
    <header className="bg-brand-500">
      {/* Mobile: the professional link gets its own row under the logo
          instead of wrapping beside it; without it the row stays 60px.
          md+: one 60px row. */}
      <div className="mx-auto flex min-h-15 max-w-page flex-col items-start justify-center gap-1 px-4 py-3 md:h-15 md:flex-row md:items-center md:justify-between md:gap-4 md:py-0">
        <Link
          to="/"
          aria-label="Nutri, home"
          className="flex items-center gap-1.5 text-xl font-semibold text-white"
        >
          <Heart aria-hidden="true" className="size-6" fill="currentColor" />
          Nutri
        </Link>
        {!onNutritionistPages && (
          <Link
            to="/nutritionists"
            className="flex items-center gap-1.5 text-xs text-white hover:underline md:text-right md:text-[13px]"
          >
            Are you a nutrition professional? Get to know our software
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </Link>
        )}
      </div>
    </header>
  )
}

export default Header

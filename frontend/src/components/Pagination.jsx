import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

const cell = 'grid h-6 min-w-6 place-items-center px-1.5'
const linkCell = `${cell} rounded-card hover:bg-brand-tint hover:text-brand-text`

// Back to the top so the guest lands on the new page's first card.
function scrollToTop() {
  window.scrollTo({ top: 0 })
}

function Arrow({ label, page, hrefFor, children }) {
  if (page === null) {
    return (
      <span
        aria-label={label}
        aria-disabled="true"
        className={`${cell} text-placeholder`}
      >
        {children}
      </span>
    )
  }
  return (
    <Link
      to={hrefFor(page)}
      aria-label={label}
      onClick={scrollToTop}
      className={linkCell}
    >
      {children}
    </Link>
  )
}

// The small strip under the results, like the mockup: < 1 2 3 >.
// `series` is the API's meta.series: page numbers, "gap", and the
// current page as {current: n}. `hrefFor(page)` builds each link.
function Pagination({ page, pages, series, hrefFor }) {
  return (
    <nav
      aria-label="Pagination"
      className="inline-flex items-center rounded-card bg-surface text-xs text-ink-muted shadow-card"
    >
      <Arrow
        label="Previous page"
        page={page > 1 ? page - 1 : null}
        hrefFor={hrefFor}
      >
        <ChevronLeft aria-hidden="true" className="size-3" />
      </Arrow>
      {series.map((item, index) => {
        if (item === 'gap') {
          return (
            <span key={`gap-${index}`} className={cell}>
              …
            </span>
          )
        }
        if (typeof item === 'object') {
          return (
            <span
              key={item.current}
              aria-current="page"
              className={`${cell} rounded-card bg-brand-tint text-brand-text`}
            >
              {item.current}
            </span>
          )
        }
        return (
          <Link
            key={item}
            to={hrefFor(item)}
            onClick={scrollToTop}
            className={linkCell}
          >
            {item}
          </Link>
        )
      })}
      <Arrow
        label="Next page"
        page={page < pages ? page + 1 : null}
        hrefFor={hrefFor}
      >
        <ChevronRight aria-hidden="true" className="size-3" />
      </Arrow>
    </nav>
  )
}

export default Pagination

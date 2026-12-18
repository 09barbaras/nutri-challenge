import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import PageArrow from '../../components/ui/PageArrow'

const cell = 'grid h-6 min-w-6 place-items-center px-1.5'
const linkCell = `${cell} rounded-card hover:bg-brand-tint hover:text-brand-text`
const arrowCell = `${cell} rounded-card`

// Back to the top so the user lands on the new page's first card.
function scrollToTop() {
  window.scrollTo({ top: 0 })
}

// The small strip under the results, like the mockup: < 1 2 3 >.
// `series` is the API's meta.series: page numbers, "gap", and the
// current page as {current: n}. `hrefFor(page)` builds each link.
function Pagination({ page, pages, series, hrefFor }) {
  const { t } = useTranslation()

  return (
    <nav
      aria-label={t('pagination.label')}
      className="inline-flex items-center rounded-card bg-surface text-xs text-ink-muted shadow-card"
    >
      <PageArrow
        label={t('pagination.previous')}
        to={page > 1 ? hrefFor(page - 1) : null}
        onClick={scrollToTop}
        className={arrowCell}
      >
        <ChevronLeft aria-hidden="true" className="size-3" />
      </PageArrow>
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
      <PageArrow
        label={t('pagination.next')}
        to={page < pages ? hrefFor(page + 1) : null}
        onClick={scrollToTop}
        className={arrowCell}
      >
        <ChevronRight aria-hidden="true" className="size-3" />
      </PageArrow>
    </nav>
  )
}

export default Pagination

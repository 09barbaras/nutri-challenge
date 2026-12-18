import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router'
import LoadError from '../../components/ui/LoadError'
import Message from '../../components/ui/Message'
import useNutritionists from '../../queries/useNutritionists'
import NutritionistCard from './NutritionistCard/NutritionistCard'
import NutritionistCardSkeleton from './NutritionistCard/NutritionistCardSkeleton'
import OriginBanner from './OriginBanner'
import Pagination from './Pagination'

// The search's results under the green band: skeletons while loading, the
// error with Try again, the empty state, or the cards and their pages.
function SearchResults({ search, hrefFor }) {
  const { t } = useTranslation()
  // During a new search the old results stay (dimmed) instead of falling
  // back to the skeletons.
  const { data, isPending, isError, isPlaceholderData, refetch } =
    useNutritionists(search)

  if (isPending) {
    return (
      <section
        aria-busy="true"
        aria-label={t('search.loading')}
        className="flex flex-col gap-4"
      >
        <NutritionistCardSkeleton />
        <NutritionistCardSkeleton />
        <NutritionistCardSkeleton />
      </section>
    )
  }

  if (isError) {
    return (
      <LoadError message={t('search.loadError')} onRetry={() => refetch()} />
    )
  }

  // A ?page= past the last page (an old link, fewer results now) goes
  // to page 1 instead of an empty list.
  if (data.meta.page > data.meta.pages) {
    return <Navigate to={hrefFor(1)} replace />
  }

  // The banner (a typed location not found) sits above either outcome.
  // While a new search loads, the old results stay, dimmed.
  return (
    <div
      aria-busy={isPlaceholderData}
      className={
        isPlaceholderData ? 'opacity-50 transition-opacity' : undefined
      }
    >
      <OriginBanner origin={data.meta.origin} />
      {data.nutritionists.length === 0 ? (
        <Message>
          <p>{t('search.empty')}</p>
          {search.q && (
            <p className="text-sm text-ink-muted">{t('search.emptyHint')}</p>
          )}
        </Message>
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {data.nutritionists.map((nutritionist) => (
              // The key holds the first service too: when a new search puts
              // another service first, the card starts over on it instead of
              // keeping the service picked before.
              <li key={`${nutritionist.id}-${nutritionist.services[0]?.id}`}>
                <NutritionistCard nutritionist={nutritionist} />
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Pagination
              page={data.meta.page}
              pages={data.meta.pages}
              series={data.meta.series}
              hrefFor={hrefFor}
            />
          </div>
        </>
      )}
    </div>
  )
}

export default SearchResults

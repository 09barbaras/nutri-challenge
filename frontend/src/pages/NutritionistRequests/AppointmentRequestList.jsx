import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router'
import LoadError from '../../components/ui/LoadError'
import RequestCard from './RequestCard'
import RequestCardSkeleton from './RequestCardSkeleton'
import RequestFiller from './RequestFiller'

// One page of a nutritionist's requests (mockup 2), 3 to a row: the
// skeletons while loading, the error with Try again, the empty state, or
// the cards (dimmed while the next page loads). `query` is
// useAppointmentRequests'; `hrefFor(page)` links to another page.

const PER_PAGE = 3
const GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-3'

function AppointmentRequestList({ query, hrefFor, onAnswer }) {
  const { t } = useTranslation()
  const { data, isPending, isError, isPlaceholderData, refetch } = query

  if (isPending) {
    return (
      <section
        aria-busy="true"
        aria-label={t('requests.loading')}
        className={GRID}
      >
        {Array.from({ length: PER_PAGE }, (_, index) => (
          <RequestCardSkeleton key={index} />
        ))}
      </section>
    )
  }

  if (isError) {
    return (
      <LoadError message={t('requests.loadError')} onRetry={() => refetch()} />
    )
  }

  const { appointment_requests: requests, meta } = data

  // A ?page= past the last page (an old link, or answers emptied the last
  // page) goes to the last page that has requests.
  if (meta.page > meta.pages) {
    return <Navigate to={hrefFor(meta.pages)} replace />
  }

  if (requests.length === 0) {
    return (
      <div className="relative">
        <div className={GRID}>
          <RequestFiller count={PER_PAGE} />
        </div>
        <p className="py-8 text-center text-ink sm:absolute sm:inset-0 sm:grid sm:place-items-center sm:py-0">
          {t('requests.empty')}
        </p>
      </div>
    )
  }

  return (
    <ul
      aria-busy={isPlaceholderData}
      className={`${GRID} ${isPlaceholderData ? 'opacity-50 transition-opacity' : ''}`}
    >
      {requests.map((request) => (
        <li key={request.id} className="grid">
          <RequestCard request={request} onAnswer={onAnswer} />
        </li>
      ))}
      <RequestFiller count={PER_PAGE - requests.length} />
    </ul>
  )
}

export default AppointmentRequestList

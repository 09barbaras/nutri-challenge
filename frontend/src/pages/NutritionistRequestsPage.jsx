import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, History } from 'lucide-react'
import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import { getAppointmentRequests } from '../api/client.js'
import { hasStatus } from '../api/errors.js'
import AnswerRequestModal from '../components/AnswerRequestModal'
import Button from '../components/Button'
import ComingSoonButton from '../components/ComingSoonButton'
import { LoadError } from '../components/Message'
import RequestCard, { RequestCardSkeleton } from '../components/RequestCard'
import PageArrow from '../components/PageArrow'
import Toast from '../components/Toast'
import useToast from '../hooks/useToast'
import { pageFrom, queryString, withPage } from '../utils/pageParam'

// Mockup 2's panel: a nutritionist's pending requests that start in the
// future, 3 per page. The arrows move between server pages (?page=), so
// reload and the back button keep the page.

const PER_PAGE = 3
const GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-3'
const ICON_BUTTON =
  'grid size-8 place-items-center rounded-card border border-border'

// Page 1 leaves ?page= out.
function hrefFor(page) {
  return { search: queryString(withPage(new URLSearchParams(), page)) }
}

// Skeletons fill the slots a short page leaves; on mobile, where the
// cards stack, they're hidden.
function Filler({ count }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={`filler-${index}`} className="hidden sm:grid">
      <RequestCardSkeleton />
    </div>
  ))
}

function Requests({ query, onAnswer }) {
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
          <Filler count={PER_PAGE} />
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
      <Filler count={PER_PAGE - requests.length} />
    </ul>
  )
}

// The API answered 401: as if no one were logged in (the id in the URL is
// no nutritionist). Logging in here means impersonating one on the picker.
function LogIn() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto max-w-page px-4 py-6">
      <div className="flex flex-col items-center gap-4 rounded-card bg-surface p-8 text-center shadow-card">
        <h1 className="text-xl font-semibold">{t('requests.logIn.title')}</h1>
        <p className="text-sm text-ink-muted">{t('requests.logIn.body')}</p>
        <Button as={Link} to="/nutritionists" size="sm" className="px-6">
          {t('requests.logIn.action')}
        </Button>
      </div>
    </div>
  )
}

function NutritionistRequestsPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const page = pageFrom(searchParams)

  // The current page stays (dimmed) while the next one loads, but only for
  // the same nutritionist: another one starts from the skeletons.
  const query = useQuery({
    queryKey: ['appointment-requests', id, page],
    queryFn: () => getAppointmentRequests(id, { page }),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === id ? previous : undefined,
  })
  const { data, error } = query

  // The request in the answer modal, and the toast after an answer (a
  // message key and count, translated when shown).
  const [answering, setAnswering] = useState(null)
  const { toast, show: showToast, dismiss: dismissToast } = useToast()

  // Every page of this nutritionist's list, so the answered card leaves
  // and the pages after it shift (or ?page= goes back one if it emptied).
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['appointment-requests', id] })

  function answered(message) {
    showToast(message)
    refresh()
  }

  if (hasStatus(error, 401)) return <LogIn />

  const meta = data?.meta
  const previous = meta && meta.page > 1 ? meta.page - 1 : null
  const next = meta && meta.page < meta.pages ? meta.page + 1 : null

  return (
    <div className="mx-auto max-w-page px-4 py-6">
      <p className="mb-3 min-h-5 text-[13px] text-ink-muted">
        {data && (
          <>
            <Trans
              i18nKey="requests.viewingAs"
              values={{ name: data.nutritionist.name }}
              components={{ name: <span className="font-semibold text-ink" /> }}
            />{' '}
            ·{' '}
            <Link
              to="/nutritionists"
              className="text-brand-text hover:underline"
            >
              {t('requests.switch')}
            </Link>
          </>
        )}
      </p>

      <section className="rounded-card border border-border bg-surface p-6 shadow-card">
        {/* Mobile: the arrows sit under the title instead of squeezing it. */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-ink">
              {t('requests.title')}
            </h1>
            <p className="text-[11px] text-ink-muted">
              {t('requests.subtitle')}
            </p>
          </div>
          <div className="flex gap-2">
            <PageArrow
              label={t('pagination.previous')}
              to={previous === null ? null : hrefFor(previous)}
              className={ICON_BUTTON}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </PageArrow>
            <PageArrow
              label={t('pagination.next')}
              to={next === null ? null : hrefFor(next)}
              className={ICON_BUTTON}
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </PageArrow>
            <ComingSoonButton
              aria-label={t('requests.history')}
              buttonClassName={`${ICON_BUTTON} text-ink`}
            >
              <History aria-hidden="true" className="size-4" />
            </ComingSoonButton>
          </div>
        </div>

        <Requests query={query} onAnswer={setAnswering} />
      </section>

      {answering && (
        <AnswerRequestModal
          nutritionistId={id}
          request={answering}
          onAnswered={answered}
          onFailed={refresh}
          onClose={() => setAnswering(null)}
        />
      )}
      <Toast
        id={toast?.id}
        message={toast && t(toast.message.key, { count: toast.message.count })}
        onDismiss={dismissToast}
      />
    </div>
  )
}

export default NutritionistRequestsPage

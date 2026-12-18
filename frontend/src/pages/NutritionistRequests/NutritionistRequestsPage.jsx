import { ChevronLeft, ChevronRight, History } from 'lucide-react'
import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import ComingSoonButton from '../../components/ui/ComingSoonButton'
import PageArrow from '../../components/ui/PageArrow'
import usePageParam from '../../hooks/usePageParam'
import useToast from '../../hooks/useToast'
import useAppointmentRequests from '../../queries/useAppointmentRequests'
import AnswerRequestModal from './AnswerRequestModal/AnswerRequestModal'
import AppointmentRequestList from './AppointmentRequestList'
import LogIn from './LogIn'
import Toast from './Toast'

// Mockup 2's panel: a nutritionist's pending requests that start in the
// future. The arrows move between server pages (?page=), so
// reload and the back button keep the page.

const ICON_BUTTON =
  'grid size-8 place-items-center rounded-card border border-border'

function NutritionistRequestsPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { page, hrefFor } = usePageParam()

  const query = useAppointmentRequests(id, page)
  const { data, refresh, isUnauthorized } = query

  // The request in the answer modal, and the toast after an answer (a
  // message key and count, translated when shown).
  const [answering, setAnswering] = useState(null)
  const { toast, show: showToast, dismiss: dismissToast } = useToast()

  // The answered card leaves and the pages after it shift (or ?page= goes
  // back one if it emptied).
  function answered(message) {
    showToast(message)
    refresh()
  }

  if (isUnauthorized) return <LogIn />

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

        <AppointmentRequestList
          query={query}
          hrefFor={hrefFor}
          onAnswer={setAnswering}
        />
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

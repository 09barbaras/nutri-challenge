import { useMutation } from '@tanstack/react-query'
import { Calendar, Clock } from 'lucide-react'
import { Trans, useTranslation } from 'react-i18next'
import {
  acceptAppointmentRequest,
  rejectAppointmentRequest,
} from '../api/client.js'
import useLocale from '../i18n/useLocale'
import { formatRequestDate, formatRequestTime } from '../utils/lisbonTime'
import Button from './Button'
import Modal from './Modal'

// The nutritionist answers one pending request: who asked, for which
// service and when, then Reject or Accept. Accepting also rejects the
// pending requests that overlap it, so the modal warns how many first.
// On success the modal closes and `onAnswered({ key, count })` gets the
// toast's message key, so the page can show it in the current language. On failure the reason stays in the modal and `onFailed()` lets the
// page refresh its list (the request may be gone or already answered).

// 404: deleted, or no longer the nutritionist's. 409 and 422 come with a
// sentence from the API ("This request was already answered.").
function failureMessage(error, t) {
  if (error.status === 404) return t('answer.gone')
  if (error.status === 409 || error.status === 422) return error.message
  return t('common.failed')
}

// The toast counts what the API actually rejected, which may differ from
// the warning if the list changed meanwhile. The count picks the
// language's plural form (answer.*_one / _other).
function acceptedMessage(autoRejectedIds) {
  const count = autoRejectedIds.length
  if (count === 0) return { key: 'answer.accepted' }
  return { key: 'answer.acceptedAndRejected', count }
}

function Detail({ icon: Icon, children }) {
  return (
    <p className="flex items-center gap-2 text-sm">
      <Icon
        aria-hidden="true"
        className="size-4 shrink-0 text-brand-text"
        strokeWidth={1.5}
      />
      {children}
    </p>
  )
}

function AnswerRequest({
  nutritionistId,
  request,
  titleId,
  close,
  onAnswered,
  onFailed,
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const {
    patient,
    service,
    starts_at: startsAt,
    ends_at: endsAt,
    overlapping_pending_count: overlappingCount = 0,
  } = request
  const answered = (message) => {
    onAnswered(message)
    close()
  }
  const rejecting = useMutation({
    mutationFn: () => rejectAppointmentRequest(nutritionistId, request.id),
    onSuccess: () => answered({ key: 'answer.rejected' }),
    onError: onFailed,
  })
  const accepting = useMutation({
    mutationFn: () => acceptAppointmentRequest(nutritionistId, request.id),
    onSuccess: ({ autoRejectedIds }) =>
      answered(acceptedMessage(autoRejectedIds)),
    onError: onFailed,
  })
  // Only one answer at a time; the latest failure is the one shown.
  const busy = rejecting.isPending || accepting.isPending
  const error = accepting.error ?? rejecting.error

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 id={titleId} className="pr-8 text-lg font-light text-ink">
          <Trans
            i18nKey="answer.title"
            values={{ name: patient.name }}
            components={{ name: <span className="text-brand-text" /> }}
          />
        </h2>
        <p className="mt-2 text-xs text-ink-muted">{patient.email}</p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">{service.name}</p>
        <Detail icon={Calendar}>{formatRequestDate(startsAt, locale)}</Detail>
        <Detail icon={Clock}>
          {`${formatRequestTime(startsAt, locale)} – ${formatRequestTime(endsAt, locale)}`}
        </Detail>
      </div>

      {overlappingCount > 0 && (
        <p className="rounded-card bg-accent-tint px-3 py-2 text-xs text-ink">
          {t('answer.warning', { count: overlappingCount })}
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-700">
          {failureMessage(error, t)}
        </p>
      )}

      {/* Reject in the app's orange, Accept in its darkest green: the
          green that keeps white text readable. */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          onClick={() => {
            accepting.reset()
            rejecting.mutate()
          }}
          disabled={busy}
          className="font-semibold hover:brightness-95"
        >
          {rejecting.isPending ? t('answer.rejecting') : t('answer.reject')}
        </Button>
        <Button
          onClick={() => {
            rejecting.reset()
            accepting.mutate()
          }}
          disabled={busy}
          variant="secondary"
          className="font-semibold hover:brightness-95"
        >
          {accepting.isPending ? t('answer.accepting') : t('answer.accept')}
        </Button>
      </div>
    </div>
  )
}

function AnswerRequestModal({ onClose, ...props }) {
  return (
    <Modal onClose={onClose}>
      {({ close, titleId }) => (
        <AnswerRequest {...props} titleId={titleId} close={close} />
      )}
    </Modal>
  )
}

export default AnswerRequestModal

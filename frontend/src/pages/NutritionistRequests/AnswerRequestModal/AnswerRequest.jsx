import { Calendar, Clock } from 'lucide-react'
import { Trans, useTranslation } from 'react-i18next'
import Button from '../../../components/ui/Button'
import useLocale from '../../../i18n/useLocale'
import useAnswerRequest from '../../../queries/useAnswerRequest'
import errorMessage from '../../../utils/errorMessage'
import { formatRequestDate, formatRequestTime } from '../../../utils/lisbonTime'
import IconLine from '../IconLine'

// 404: deleted, or no longer the nutritionist's. 409 and 422 come with a
// sentence from the API ("This request was already answered.").
const failureMessage = (error, t) =>
  errorMessage(error, t, { 404: 'answer.gone' })

// The toast counts what the API actually rejected, which may differ from
// the warning if the list changed meanwhile. The count picks the
// language's plural form (answer.*_one / _other).
function acceptedMessage(autoRejectedIds) {
  const count = autoRejectedIds.length
  if (count === 0) return { key: 'answer.accepted' }
  return { key: 'answer.acceptedAndRejected', count }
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
  const { inFlight, error, reject, accept } = useAnswerRequest(
    nutritionistId,
    request.id,
    {
      onRejected: () => answered({ key: 'answer.rejected' }),
      onAccepted: ({ autoRejectedIds }) =>
        answered(acceptedMessage(autoRejectedIds)),
      onFailed,
    },
  )
  const busy = inFlight !== null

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
        <IconLine icon={Calendar} className="text-sm">
          {formatRequestDate(startsAt, locale)}
        </IconLine>
        <IconLine icon={Clock} className="text-sm">
          {`${formatRequestTime(startsAt, locale)} – ${formatRequestTime(endsAt, locale)}`}
        </IconLine>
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
          onClick={reject}
          disabled={busy}
          className="font-semibold hover:brightness-95"
        >
          {inFlight === 'reject' ? t('answer.rejecting') : t('answer.reject')}
        </Button>
        <Button
          onClick={accept}
          disabled={busy}
          variant="secondary"
          className="font-semibold hover:brightness-95"
        >
          {inFlight === 'accept' ? t('answer.accepting') : t('answer.accept')}
        </Button>
      </div>
    </div>
  )
}

export default AnswerRequest

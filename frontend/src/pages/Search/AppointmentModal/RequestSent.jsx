import { Trans, useTranslation } from 'react-i18next'
import Button from '../../../components/ui/Button'
import useLocale from '../../../i18n/useLocale'
import { formatLisbon } from '../../../utils/lisbonTime'

// The appointment modal after sending: what was asked for, where the
// answer goes, and the patient's earlier pending request it cancelled.

function replacedMessage(replaced, nutritionist, locale, t) {
  const when = formatLisbon(replaced.starts_at, locale, { year: false })
  return replaced.nutritionist_id === nutritionist.id
    ? t('appointment.replacesOwn', { when })
    : t('appointment.replacesOther', {
        name: replaced.nutritionist_name,
        when,
      })
}

function RequestSent({ nutritionist, service, sent, titleId, onClose }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const { appointmentRequest: request, replaced } = sent

  return (
    <>
      <h2 id={titleId} className="pr-8 text-lg font-light text-ink">
        <Trans
          i18nKey="appointment.sentTitle"
          values={{ name: nutritionist.name }}
          components={{ name: <span className="text-brand-text" /> }}
        />
      </h2>
      <p className="mt-2 text-sm text-ink">
        {service.name} · {formatLisbon(request.starts_at, locale)}
      </p>
      <p className="mt-4 text-sm text-ink-muted">
        {t('appointment.willEmail', { email: request.patient.email })}
      </p>
      {replaced && (
        <p className="mt-2 text-sm text-ink-muted">
          {replacedMessage(replaced, nutritionist, locale, t)}
        </p>
      )}
      <Button
        variant="tint"
        onClick={onClose}
        className="mt-6 w-full font-semibold"
      >
        {t('appointment.done')}
      </Button>
    </>
  )
}

export default RequestSent

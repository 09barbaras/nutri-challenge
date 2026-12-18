import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import useAppointmentRequestForm from '../hooks/useAppointmentRequestForm'
import useLocale from '../i18n/useLocale'
import formatPrice from '../utils/formatPrice'
import Button from './Button'
import Modal from './Modal'
import RequestFormFields from './RequestFormFields'
import RequestSent from './RequestSent'

// A patient asks for an appointment with the service picked on the card,
// in the app's Modal shell: the form, then what was sent.

function ServiceSummary({ service }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const { location } = service
  const place = [location.name, location.address, location.city]
    .filter(Boolean)
    .join(', ')

  return (
    <dl className="mt-2 space-y-0.5 text-xs text-ink-muted">
      <div className="flex gap-1">
        <dt className="sr-only">{t('card.service')}</dt>
        <dd>
          {service.name} ·{' '}
          {formatPrice(service.price_cents, service.currency, locale)}
        </dd>
      </div>
      <div>
        <dt className="sr-only">{t('card.location')}</dt>
        <dd>{place}</dd>
      </div>
    </dl>
  )
}

function RequestForm({ nutritionist, service, titleId, onSent }) {
  const { t } = useTranslation()
  const form = useAppointmentRequestForm(service, onSent)

  function handleSubmit(event) {
    event.preventDefault()
    form.submit()
  }

  return (
    <>
      <h2 id={titleId} className="pr-8 text-lg font-light text-ink">
        <Trans
          i18nKey="appointment.title"
          values={{ name: nutritionist.name }}
          components={{ name: <span className="text-brand-text" /> }}
        />
      </h2>
      <ServiceSummary service={service} />

      <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
        <RequestFormFields form={form} />

        {form.general && (
          <p role="alert" className="text-xs text-red-700">
            {form.general}
          </p>
        )}

        <Button
          type="submit"
          disabled={form.sending}
          className="w-full font-semibold"
        >
          {form.sending ? t('appointment.sending') : t('appointment.submit')}
        </Button>
      </form>
    </>
  )
}

function AppointmentModal({ nutritionist, service, onClose }) {
  const [sent, setSent] = useState(null)

  return (
    <Modal onClose={onClose}>
      {({ close, titleId }) =>
        sent ? (
          <RequestSent
            nutritionist={nutritionist}
            service={service}
            sent={sent}
            titleId={titleId}
            onClose={close}
          />
        ) : (
          <RequestForm
            nutritionist={nutritionist}
            service={service}
            titleId={titleId}
            onSent={setSent}
          />
        )
      }
    </Modal>
  )
}

export default AppointmentModal

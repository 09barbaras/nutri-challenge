import { Trans, useTranslation } from 'react-i18next'
import Button from '../../../components/ui/Button'
import useAppointmentRequestForm from '../../../hooks/useAppointmentRequestForm'
import RequestFormFields from './RequestFormFields'
import ServiceSummary from './ServiceSummary'

// The appointment request form: title, the service, the fields, any
// general error and the submit button.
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

export default RequestForm

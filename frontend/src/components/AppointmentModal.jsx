import { useId, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Trans, useTranslation } from 'react-i18next'
import { createAppointmentRequest } from '../api/client.js'
import useLocale from '../i18n/useLocale'
import formatPrice from '../utils/formatPrice'
import { formatLisbon, toLisbonIso } from '../utils/lisbonTime'
import mapFormError from '../utils/mapFormError'
import { timeSlots } from '../utils/slots'
import Button from './Button'
import DateCalendar from './DateCalendar'
import { Field, FieldError } from './Field'
import Modal from './Modal'

// A patient asks for an appointment with the service picked on the card,
// in the app's Modal shell.

const inputClass =
  'h-11 w-full rounded-card border border-border bg-surface px-3 text-sm text-ink placeholder:text-placeholder focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-500 aria-invalid:border-red-700'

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
  const ids = {
    name: useId(),
    email: useId(),
    startsAt: useId(),
  }
  // Read once when the form opens: the calendar and the time list agree
  // on "today", and the API has the final say at submit.
  const [now] = useState(() => new Date())
  const [values, setValues] = useState({
    name: '',
    email: '',
    date: '',
    time: '',
  })
  const mutation = useMutation({
    mutationFn: createAppointmentRequest,
    onSuccess: onSent,
  })
  const { fields: errors, general } = mapFormError(mutation.error, t)

  const set = (field) => (event) =>
    setValues((current) => ({ ...current, [field]: event.target.value }))

  const slots = values.date
    ? timeSlots(service.duration_minutes, values.date, now)
    : []
  const timePlaceholder = !values.date
    ? t('appointment.pickDateFirst')
    : slots.length
      ? t('appointment.selectTime')
      : t('appointment.noTimesLeft')

  // A new day keeps the time only if that day offers it too.
  function setDate(date) {
    setValues((current) => {
      const offered = timeSlots(service.duration_minutes, date, now)
      return {
        ...current,
        date,
        time: offered.includes(current.time) ? current.time : '',
      }
    })
  }

  // Required fields are checked by the API, so every error shows inline
  // in one place, the same way.
  function handleSubmit(event) {
    event.preventDefault()
    mutation.mutate({
      serviceId: service.id,
      startsAt: toLisbonIso(values.date, values.time),
      patient: { name: values.name, email: values.email },
    })
  }

  const describedBy = (field, id) => (errors[field] ? id : undefined)
  const invalid = (field) => (errors[field] ? true : undefined)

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
        <Field
          label={t('form.name')}
          error={<FieldError id={ids.name} message={errors['patient.name']} />}
        >
          <input
            type="text"
            autoComplete="name"
            required
            maxLength={100}
            value={values.name}
            onChange={set('name')}
            aria-invalid={invalid('patient.name')}
            aria-describedby={describedBy('patient.name', ids.name)}
            className={inputClass}
          />
        </Field>

        <Field
          label={t('form.email')}
          error={
            <FieldError id={ids.email} message={errors['patient.email']} />
          }
        >
          <input
            type="email"
            autoComplete="email"
            required
            value={values.email}
            onChange={set('email')}
            aria-invalid={invalid('patient.email')}
            aria-describedby={describedBy('patient.email', ids.email)}
            className={inputClass}
          />
        </Field>

        <div>
          <fieldset aria-describedby={describedBy('starts_at', ids.startsAt)}>
            <legend className="mb-1 text-xs font-semibold text-ink">
              {t('appointment.date')}
            </legend>
            <DateCalendar value={values.date} onChange={setDate} now={now} />
          </fieldset>
          <div className="mt-4">
            <Field label={t('appointment.time')}>
              <select
                required
                disabled={slots.length === 0}
                value={values.time}
                onChange={set('time')}
                aria-invalid={invalid('starts_at')}
                aria-describedby={describedBy('starts_at', ids.startsAt)}
                className={`${inputClass} disabled:cursor-not-allowed disabled:text-placeholder`}
              >
                <option value="">{timePlaceholder}</option>
                {slots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <FieldError id={ids.startsAt} message={errors.starts_at} />
        </div>

        {general && (
          <p role="alert" className="text-xs text-red-700">
            {general}
          </p>
        )}

        <Button
          type="submit"
          disabled={mutation.isPending}
          className="w-full font-semibold"
        >
          {mutation.isPending
            ? t('appointment.sending')
            : t('appointment.submit')}
        </Button>
      </form>
    </>
  )
}

// The patient's earlier pending request, cancelled by this one.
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

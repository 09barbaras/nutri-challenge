import { useEffect, useId, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { ValidationError, createAppointmentRequest } from '../api/client.js'
import formatPrice from '../utils/formatPrice'
import { formatLisbon, toLisbonIso } from '../utils/lisbonTime'
import { timeSlots } from '../utils/slots'
import DateCalendar from './DateCalendar'

// A guest asks for an appointment with the service picked on the card.
// Native <dialog> + showModal(): the browser blocks the page behind it,
// keeps focus inside and closes on Escape ("cancel"). A click on the
// backdrop lands on the <dialog> itself (the content fills it), so that
// closes it too. Mounted only while open, so each opening starts fresh.

const FIELD_LABELS = {
  'patient.name': 'Name',
  'patient.email': 'Email',
  starts_at: 'Date and time',
}

function generalMessage(error) {
  if (!error) return null
  if (!(error instanceof ValidationError)) {
    return 'Something went wrong. Please try again.'
  }
  if (error.errors.service_id) return 'This service is no longer available.'
  return null
}

// Rails' field messages are lowercase fragments ("must be on a weekday")
// that need the label in front; one starting with a capital is already a
// full sentence ("This time is no longer available. …").
function fullMessage(field, message) {
  const isSentence = message[0] !== message[0].toLowerCase()
  return isSentence ? message : `${FIELD_LABELS[field]} ${message}`
}

function FieldError({ id, field, errors }) {
  const messages = errors[field]
  if (!messages?.length) return null

  return (
    <p id={id} className="mt-1 text-xs text-red-700">
      {messages.map((message) => fullMessage(field, message)).join('. ')}
    </p>
  )
}

// The error sits outside the <label> so it doesn't become part of the
// field's name; aria-describedby links it instead.
function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-xs text-ink">
        <span className="mb-1 block font-semibold">{label}</span>
        {children}
      </label>
      {error}
    </div>
  )
}

const inputClass =
  'h-11 w-full rounded-card border border-border bg-surface px-3 text-sm text-ink placeholder:text-placeholder focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-500 aria-invalid:border-red-700'

function ServiceSummary({ service }) {
  const { location } = service
  const place = [location.name, location.address, location.city]
    .filter(Boolean)
    .join(', ')

  return (
    <dl className="mt-2 space-y-0.5 text-xs text-ink-muted">
      <div className="flex gap-1">
        <dt className="sr-only">Service</dt>
        <dd>
          {service.name} · {formatPrice(service.price_cents, service.currency)}
        </dd>
      </div>
      <div>
        <dt className="sr-only">Location</dt>
        <dd>{place}</dd>
      </div>
    </dl>
  )
}

function RequestForm({ nutritionist, service, titleId, onSent }) {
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
  const errors =
    mutation.error instanceof ValidationError ? mutation.error.errors : {}
  const general = generalMessage(mutation.error)

  const set = (field) => (event) =>
    setValues((current) => ({ ...current, [field]: event.target.value }))

  const slots = values.date
    ? timeSlots(service.duration_minutes, values.date, now)
    : []
  const timePlaceholder = !values.date
    ? 'Pick a date first'
    : slots.length
      ? 'Select a time'
      : 'No times left today'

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
        Request an appointment with{' '}
        <span className="text-brand-text">{nutritionist.name}</span>
      </h2>
      <ServiceSummary service={service} />

      <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Field
          label="Name"
          error={
            <FieldError id={ids.name} field="patient.name" errors={errors} />
          }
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
          label="Email"
          error={
            <FieldError id={ids.email} field="patient.email" errors={errors} />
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
              Date
            </legend>
            <DateCalendar value={values.date} onChange={setDate} now={now} />
          </fieldset>
          <div className="mt-4">
            <Field label="Time">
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
          <FieldError id={ids.startsAt} field="starts_at" errors={errors} />
        </div>

        {general && (
          <p role="alert" className="text-xs text-red-700">
            {general}
          </p>
        )}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="h-11 w-full rounded-card bg-accent-500 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-70"
        >
          {mutation.isPending ? 'Sending…' : 'Request appointment'}
        </button>
      </form>
    </>
  )
}

// The patient's earlier pending request, cancelled by this one.
function replacedMessage(replaced, nutritionist) {
  const when = formatLisbon(replaced.starts_at, { year: false })
  return replaced.nutritionist_id === nutritionist.id
    ? `This replaces your previous pending request (${when}).`
    : `This replaces your pending request with ${replaced.nutritionist_name} (${when}).`
}

function RequestSent({ nutritionist, service, sent, titleId, onClose }) {
  const { appointmentRequest: request, replaced } = sent

  return (
    <>
      <h2 id={titleId} className="pr-8 text-lg font-light text-ink">
        Request sent to{' '}
        <span className="text-brand-text">{nutritionist.name}</span>
      </h2>
      <p className="mt-2 text-sm text-ink">
        {service.name} · {formatLisbon(request.starts_at)}
      </p>
      <p className="mt-4 text-sm text-ink-muted">
        We&apos;ll email you at {request.patient.email} when it&apos;s answered.
      </p>
      {replaced && (
        <p className="mt-2 text-sm text-ink-muted">
          {replacedMessage(replaced, nutritionist)}
        </p>
      )}
      <button
        type="button"
        onClick={onClose}
        className="mt-6 h-11 w-full rounded-card bg-brand-tint text-sm font-semibold text-brand-text"
      >
        Done
      </button>
    </>
  )
}

function AppointmentModal({ nutritionist, service, onClose }) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const [sent, setSent] = useState(null)

  // No cleanup: closing would fire "close" and, under StrictMode's double
  // effects, unmount the modal right after it opens. Removing the dialog
  // from the page is enough.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  // Every way out closes the <dialog> first (Escape does so natively):
  // that's what hands focus back to the button that opened it. Its "close"
  // event then tells the parent to unmount it.
  const close = () => dialogRef.current.close()

  function handleClick(event) {
    if (event.target === dialogRef.current) close()
  }

  return (
    // The click handler only catches backdrop clicks; Escape is handled
    // natively by the dialog.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={handleClick}
      className="m-auto w-full max-w-md rounded-card border-0 bg-surface p-0 text-ink shadow-lg backdrop:bg-ink/50"
    >
      <div className="relative p-6">
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="absolute top-4 right-4 rounded-sm p-1 text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>

        {sent ? (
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
        )}
      </div>
    </dialog>
  )
}

export default AppointmentModal

import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import DateCalendar from './DateCalendar'
import Field from './Field'
import FieldError from './FieldError'

// The appointment request's fields: name, email, then the day on the
// calendar and a time it offers. Each API error sits under its field,
// linked by aria-describedby; the date and time share starts_at's.

const inputClass =
  'h-11 w-full rounded-card border border-border bg-surface px-3 text-sm text-ink placeholder:text-placeholder focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-500 aria-invalid:border-red-700'

function timePlaceholder(date, slots, t) {
  if (!date) return t('appointment.pickDateFirst')
  return slots.length
    ? t('appointment.selectTime')
    : t('appointment.noTimesLeft')
}

function RequestFormFields({ form }) {
  const { t } = useTranslation()
  const ids = { name: useId(), email: useId(), startsAt: useId() }
  const { values, errors, slots, now, setField, setDate } = form

  const onChange = (field) => (event) => setField(field, event.target.value)
  const describedBy = (field, id) => (errors[field] ? id : undefined)
  const invalid = (field) => (errors[field] ? true : undefined)

  return (
    <>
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
          onChange={onChange('name')}
          aria-invalid={invalid('patient.name')}
          aria-describedby={describedBy('patient.name', ids.name)}
          className={inputClass}
        />
      </Field>

      <Field
        label={t('form.email')}
        error={<FieldError id={ids.email} message={errors['patient.email']} />}
      >
        <input
          type="email"
          autoComplete="email"
          required
          value={values.email}
          onChange={onChange('email')}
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
              onChange={onChange('time')}
              aria-invalid={invalid('starts_at')}
              aria-describedby={describedBy('starts_at', ids.startsAt)}
              className={`${inputClass} disabled:cursor-not-allowed disabled:text-placeholder`}
            >
              <option value="">{timePlaceholder(values.date, slots, t)}</option>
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
    </>
  )
}

export default RequestFormFields

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import useCreateAppointmentRequest from '../queries/useCreateAppointmentRequest'
import { toLisbonIso } from '../utils/lisbonTime'
import mapFormError from '../utils/mapFormError'
import { timeSlots } from '../utils/slots'

const EMPTY = { name: '', email: '', date: '', time: '' }

// The appointment request form's state: the values, the times the picked
// day offers, and sending. `now` is read once when the form opens, so the
// calendar and the time list agree on "today"; the API has the final say
// at submit. Required fields are checked by the API too, so every error
// comes back the same way: `errors` by field, `general` for the rest.
export default function useAppointmentRequestForm(service, onSent) {
  const { t } = useTranslation()
  const [now] = useState(() => new Date())
  const [values, setValues] = useState(EMPTY)
  const mutation = useCreateAppointmentRequest(onSent)
  const { fields: errors, general } = mapFormError(mutation.error, t)

  const slotsOn = (date) => timeSlots(service.duration_minutes, date, now)
  const slots = values.date ? slotsOn(values.date) : []

  const setField = (field, value) =>
    setValues((current) => ({ ...current, [field]: value }))

  // A new day keeps the time only if that day offers it too.
  const setDate = (date) =>
    setValues((current) => ({
      ...current,
      date,
      time: slotsOn(date).includes(current.time) ? current.time : '',
    }))

  const submit = () =>
    mutation.mutate({
      serviceId: service.id,
      startsAt: toLisbonIso(values.date, values.time),
      patient: { name: values.name, email: values.email },
    })

  return {
    values,
    now,
    slots,
    errors,
    general,
    sending: mutation.isPending,
    setField,
    setDate,
    submit,
  }
}

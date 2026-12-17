import { ValidationError } from '../api/client.js'

// What the appointment form shows for a failed request: one message per
// field (shown inline) and one general message (shown above the button).
// `t` is the caller's translate function (useTranslation), so this stays
// a plain function.

// The label (a key in form.*) for each field the API reports on.
const FIELD_LABELS = {
  'patient.name': 'form.name',
  'patient.email': 'form.email',
  starts_at: 'form.dateAndTime',
}

// Rails' field messages are lowercase fragments ("must be on a weekday")
// that need the label in front; one starting with a capital is already a
// full sentence ("This time is no longer available. …").
function fullMessage(field, message, t) {
  const isSentence = message[0] !== message[0].toLowerCase()
  return isSentence ? message : `${t(FIELD_LABELS[field])} ${message}`
}

function generalMessage(error, t) {
  if (error instanceof ValidationError) {
    return error.errors.service_id ? t('form.serviceGone') : null
  }
  // A 409 is a sentence from the API; anything else is unexpected.
  return error.status === 409 ? error.message : t('common.failed')
}

function formErrors(error, t) {
  if (!error) return { fields: {}, general: null }

  const fields = {}
  if (error instanceof ValidationError) {
    for (const [field, messages] of Object.entries(error.errors)) {
      if (!(field in FIELD_LABELS) || !messages?.length) continue
      fields[field] = messages
        .map((message) => fullMessage(field, message, t))
        .join('. ')
    }
  }
  return { fields, general: generalMessage(error, t) }
}

export default formErrors

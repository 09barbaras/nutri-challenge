import { ValidationError } from '../api/client.js'

// What the appointment form shows for a failed request: one message per
// field (shown inline) and one general message (shown above the button).

const FIELD_LABELS = {
  'patient.name': 'Name',
  'patient.email': 'Email',
  starts_at: 'Date and time',
}

// Rails' field messages are lowercase fragments ("must be on a weekday")
// that need the label in front; one starting with a capital is already a
// full sentence ("This time is no longer available. …").
function fullMessage(field, message) {
  const isSentence = message[0] !== message[0].toLowerCase()
  return isSentence ? message : `${FIELD_LABELS[field]} ${message}`
}

function generalMessage(error) {
  if (error instanceof ValidationError) {
    return error.errors.service_id
      ? 'This service is no longer available.'
      : null
  }
  // A 409 is a sentence from the API; anything else is unexpected.
  return error.status === 409
    ? error.message
    : 'Something went wrong. Please try again.'
}

function formErrors(error) {
  if (!error) return { fields: {}, general: null }

  const fields = {}
  if (error instanceof ValidationError) {
    for (const [field, messages] of Object.entries(error.errors)) {
      if (!(field in FIELD_LABELS) || !messages?.length) continue
      fields[field] = messages
        .map((message) => fullMessage(field, message))
        .join('. ')
    }
  }
  return { fields, general: generalMessage(error) }
}

export default formErrors

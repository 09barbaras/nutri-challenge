// A failed API response. `status` lets a page tell "who are you?" (401)
// or "not found" (404) from a failure; `apiMessage` is the API's own
// sentence ({ error }) when it sent one, else null. Without one, the
// message is `fallback` (the client passes "GET /path failed with 500"
// for the logs).
export class ApiError extends Error {
  constructor(status, body, fallback = `The API answered ${status}`) {
    const apiMessage = body?.error ?? null
    super(apiMessage ?? fallback)
    this.name = 'ApiError'
    this.status = status
    this.apiMessage = apiMessage
  }
}

// A 422 with field errors: `errors` maps each field to its messages
// (patient ones as "patient.name"), so a form can show them inline.
export class ValidationError extends ApiError {
  constructor(errors) {
    super(422, null, 'Validation failed')
    this.name = 'ValidationError'
    this.errors = errors
  }
}

// Whether error is an API failure with one of these statuses (not, say,
// a network error).
export function hasStatus(error, ...statuses) {
  return error instanceof ApiError && statuses.includes(error.status)
}

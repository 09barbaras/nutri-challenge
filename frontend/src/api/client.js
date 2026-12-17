import i18n from '../i18n'
import { queryString, withPage } from '../utils/pageParam'

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

// A 422 from the API: `errors` maps each field to its messages
// (patient ones as "patient.name"), so a form can show them inline.
export class ValidationError extends Error {
  constructor(errors) {
    super('Validation failed')
    this.name = 'ValidationError'
    this.status = 422
    this.errors = errors
  }
}

// A failed response as an error: `status` lets a page tell "not found"
// (404) or "who are you?" (401) from a failure, and the message is the
// API's own ({ error }) when it sent one. A 422 with field errors is a
// ValidationError.
async function failure(method, path, response) {
  const body = await response.json().catch(() => null)
  if (response.status === 422 && body?.errors) {
    return new ValidationError(body.errors)
  }
  return Object.assign(
    new Error(
      body?.error ?? `${method} ${path} failed with ${response.status}`,
    ),
    { status: response.status },
  )
}

// A JSON request, with an optional JSON body; returns the parsed body or
// throws (see failure). Accept-Language asks the API to answer in the
// app's language, so its messages match the page.
async function apiRequest(method, path, { headers = {}, body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'Accept-Language': i18n.resolvedLanguage,
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) throw await failure(method, path, response)
  return response.json()
}

export const apiGet = (path, options) => apiRequest('GET', path, options)

export const apiPatch = (path, options) => apiRequest('PATCH', path, options)

export const apiPost = (path, body) => apiRequest('POST', path, { body })

// Returns the whole body ({ nutritionists, meta }); origin joins it later.
// A blank q is left out, which lists everyone; so is page 1.
// position ({ lat, lng }, the crosshair) overrides location.
export function getNutritionists({
  q = '',
  location = '',
  position = null,
  page = 1,
} = {}) {
  const params = new URLSearchParams()
  const term = q.trim()
  if (term) params.set('q', term)
  const place = location.trim()
  if (place) params.set('location', place)
  if (position) {
    params.set('lat', position.lat)
    params.set('lng', position.lng)
  }
  return apiGet(`/api/v1/nutritionists${queryString(withPage(params, page))}`)
}

// The impersonation picker: every nutritionist by name, each with
// pending_count (their upcoming pending requests).
export async function getNutritionistPicker() {
  const { nutritionists } = await apiGet('/api/v1/nutritionists/picker')
  return nutritionists
}

// Stands in for signing in: the API reads the picked nutritionist from
// this header, as it would from a session.
function asNutritionist(nutritionistId) {
  return { headers: { 'X-Nutritionist-Id': String(nutritionistId) } }
}

// The nutritionist's pending requests that start in the future, soonest
// first, 3 per page: { nutritionist, appointment_requests, meta }. Page 1
// leaves ?page= out. Throws with status 401 for an unknown nutritionist.
export function getAppointmentRequests(nutritionistId, { page = 1 } = {}) {
  const query = queryString(withPage(new URLSearchParams(), page))
  return apiGet(
    `/api/v1/appointment_requests${query}`,
    asNutritionist(nutritionistId),
  )
}

// Rejects one of the nutritionist's pending requests and returns it. Throws
// with the status and the API's message: 404 (gone or not theirs), 409
// (already answered), 422 (expired).
export async function rejectAppointmentRequest(nutritionistId, id) {
  const { appointment_request: appointmentRequest } = await apiPatch(
    `/api/v1/appointment_requests/${id}/reject`,
    asNutritionist(nutritionistId),
  )
  return appointmentRequest
}

// Accepts one of the nutritionist's pending requests. The API rejects the
// pending requests that overlap it: returns { appointmentRequest,
// autoRejectedIds }. Throws like rejectAppointmentRequest, plus 409 "This
// time was just taken." when it overlaps an accepted request.
export async function acceptAppointmentRequest(nutritionistId, id) {
  const {
    appointment_request: appointmentRequest,
    auto_rejected_ids: autoRejectedIds,
  } = await apiPatch(
    `/api/v1/appointment_requests/${id}/accept`,
    asNutritionist(nutritionistId),
  )
  return { appointmentRequest, autoRejectedIds }
}

// Returns the created request. Throws a ValidationError on a 422, and
// with the API's message on a 409 (another request for this email at the
// same time).
export async function createAppointmentRequest({
  serviceId,
  startsAt,
  patient,
}) {
  const { appointment_request: appointmentRequest, replaced } = await apiPost(
    '/api/v1/appointment_requests',
    { service_id: serviceId, starts_at: startsAt, patient },
  )
  // replaced: the patient's earlier pending request, now cancelled, or null.
  return { appointmentRequest, replaced }
}

import i18n from '../i18n'
import { ApiError, ValidationError } from './errors.js'
import { queryString, withPage } from '../utils/pageParam'

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

// Callers catch these; re-exported so the client is the one import.
export { ApiError, ValidationError }

// A success's body as JSON, or null when it's empty (a 204). A body
// that isn't JSON throws: something other than the API answered.
async function bodyOf(response) {
  const text = await response.text()
  return text ? JSON.parse(text) : null
}

// A failure's body as JSON, or null when it's empty or not JSON (a
// proxy's HTML error page), so the error still carries the status.
async function failureBodyOf(response) {
  try {
    return await bodyOf(response)
  } catch {
    return null
  }
}

// A failed response as an ApiError; a 422 with field errors is a
// ValidationError.
async function failure(method, path, response) {
  const body = await failureBodyOf(response)
  if (response.status === 422 && body?.errors) {
    return new ValidationError(body.errors)
  }
  const fallback = `${method} ${path} failed with ${response.status}`
  return new ApiError(response.status, body, fallback)
}

// A JSON request, with an optional JSON body; returns the parsed body
// (null when empty) or throws an ApiError. Accept-Language asks the API
// to answer in the app's language, so its messages match the page.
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
  return bodyOf(response)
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

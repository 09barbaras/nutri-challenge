import i18n from '../i18n'
import { ApiError, ValidationError } from './errors.js'

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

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

// Stands in for signing in: the API reads the picked nutritionist from
// this header, as it would from a session.
export function asNutritionist(nutritionistId) {
  return { headers: { 'X-Nutritionist-Id': String(nutritionistId) } }
}

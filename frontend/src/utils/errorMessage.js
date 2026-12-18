import { ApiError, hasStatus } from '../api/errors.js'

// The one sentence to show for a failed request. 409 and 422 come with a
// sentence from the API ("This request was already answered."); anything
// else (other statuses, a network error) gets the generic message.
// `overrides` maps a status to the caller's own key, e.g. { 404:
// 'answer.gone' }. `t` is the caller's translate function.
export default function errorMessage(error, t, overrides = {}) {
  const key = error instanceof ApiError && overrides[error.status]
  if (key) return t(key)
  if (hasStatus(error, 409, 422) && error.apiMessage) return error.apiMessage
  return t('common.failed')
}

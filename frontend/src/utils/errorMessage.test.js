import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/errors.js'
import i18n from '../i18n'
import errorMessage from './errorMessage'

const t = i18n.t
const failed = 'Something went wrong. Please try again.'

describe('errorMessage', () => {
  it.each([409, 422])("shows the API's sentence for a %i", (status) => {
    const error = new ApiError(status, { error: 'Already answered.' })

    expect(errorMessage(error, t)).toBe('Already answered.')
  })

  it('shows the generic message for other statuses', () => {
    const error = new ApiError(500, { error: 'Internal error' })

    expect(errorMessage(error, t)).toBe(failed)
  })

  it('shows the generic message for a 409 without a sentence', () => {
    expect(errorMessage(new ApiError(409, null), t)).toBe(failed)
  })

  it('shows the generic message for a network error', () => {
    expect(errorMessage(new TypeError('Failed to fetch'), t)).toBe(failed)
  })

  it('lets the caller word a status in its own copy', () => {
    const error = new ApiError(404, { error: 'Not found' })

    expect(errorMessage(error, t, { 404: 'answer.gone' })).toBe(
      t('answer.gone'),
    )
  })
})

import { describe, expect, it } from 'vitest'
import { ApiError, hasStatus, ValidationError } from './errors.js'

describe('ApiError', () => {
  it("keeps the status and the API's own message", () => {
    const error = new ApiError(409, { error: 'This time was just taken.' })

    expect(error).toBeInstanceOf(Error)
    expect(error.status).toBe(409)
    expect(error.apiMessage).toBe('This time was just taken.')
    expect(error.message).toBe('This time was just taken.')
  })

  it('has no API message when the API sent none', () => {
    const error = new ApiError(500, null)

    expect(error.apiMessage).toBeNull()
    expect(error.message).toBe('The API answered 500')
  })
})

describe('ValidationError', () => {
  it('is a 422 ApiError with the field errors', () => {
    const error = new ValidationError({ starts_at: ['is invalid'] })

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(422)
    expect(error.errors).toEqual({ starts_at: ['is invalid'] })
  })
})

describe('hasStatus', () => {
  it('matches an ApiError with one of the statuses', () => {
    expect(hasStatus(new ApiError(401, null), 401)).toBe(true)
    expect(hasStatus(new ApiError(409, null), 409, 422)).toBe(true)
    expect(hasStatus(new ApiError(500, null), 409, 422)).toBe(false)
  })

  it('is false for anything else', () => {
    expect(hasStatus(null, 401)).toBe(false)
    expect(hasStatus(new TypeError('Failed to fetch'), 401)).toBe(false)
  })
})

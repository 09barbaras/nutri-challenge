import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../test/server.js'
import { API_URL, apiGet, apiPatch } from './client.js'
import { ApiError, ValidationError } from './errors.js'

// How apiRequest turns responses into values and errors.
const url = `${API_URL}/api/v1/test`

describe('apiRequest', () => {
  it('returns null for an empty success (204)', async () => {
    server.use(http.patch(url, () => new HttpResponse(null, { status: 204 })))

    await expect(apiPatch('/api/v1/test')).resolves.toBeNull()
  })

  it('throws on a success that is not JSON', async () => {
    server.use(http.get(url, () => HttpResponse.html('<html></html>')))

    await expect(apiGet('/api/v1/test')).rejects.toThrow(SyntaxError)
  })

  it('throws an ApiError with the status for a failure that is not JSON', async () => {
    server.use(
      http.get(url, () =>
        HttpResponse.html('<h1>Bad gateway</h1>', { status: 502 }),
      ),
    )

    const error = await apiGet('/api/v1/test').catch((e) => e)

    expect(error).toMatchObject({ status: 502, apiMessage: null })
    expect(error.message).toBe('GET /api/v1/test failed with 502')
  })

  it('throws an ApiError with the status and message', async () => {
    server.use(
      http.get(url, () =>
        HttpResponse.json({ error: 'Not found' }, { status: 404 }),
      ),
    )

    const error = await apiGet('/api/v1/test').catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, apiMessage: 'Not found' })
  })

  it('throws an ApiError without a message for an empty failure', async () => {
    server.use(http.get(url, () => new HttpResponse(null, { status: 500 })))

    const error = await apiGet('/api/v1/test').catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 500, apiMessage: null })
  })

  it('throws a ValidationError for a 422 with field errors', async () => {
    server.use(
      http.get(url, () =>
        HttpResponse.json(
          { errors: { starts_at: ['is invalid'] } },
          { status: 422 },
        ),
      ),
    )

    const error = await apiGet('/api/v1/test').catch((e) => e)

    expect(error).toBeInstanceOf(ValidationError)
    expect(error.errors).toEqual({ starts_at: ['is invalid'] })
  })
})

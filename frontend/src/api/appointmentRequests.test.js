import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { nutritionistRequests, server } from '../test/server.js'
import {
  acceptAppointmentRequest,
  getAppointmentRequests,
  rejectAppointmentRequest,
} from './appointmentRequests.js'
import { API_URL } from './client.js'

describe('getAppointmentRequests', () => {
  const url = `${API_URL}/api/v1/appointment_requests`

  it("returns the nutritionist's pending requests with the page meta", async () => {
    await expect(getAppointmentRequests(1)).resolves.toEqual(
      nutritionistRequests,
    )
  })

  it('sends ?page= from page 2 on', async () => {
    const searches = []
    server.use(
      http.get(url, ({ request }) => {
        searches.push(new URL(request.url).search)
        return HttpResponse.json(nutritionistRequests)
      }),
    )

    await getAppointmentRequests(1, { page: 2 })
    await getAppointmentRequests(1, { page: 1 })

    expect(searches).toEqual(['?page=2', ''])
  })

  it('acts as the nutritionist through the X-Nutritionist-Id header', async () => {
    const headers = []
    server.use(
      http.get(url, ({ request }) => {
        headers.push(request.headers.get('X-Nutritionist-Id'))
        return HttpResponse.json(nutritionistRequests)
      }),
    )

    await getAppointmentRequests(7)

    expect(headers).toEqual(['7'])
  })

  it('throws with the status for an unknown nutritionist', async () => {
    await expect(getAppointmentRequests(99)).rejects.toMatchObject({
      status: 401,
    })
  })

  it('throws when the API fails', async () => {
    server.use(http.get(url, () => new HttpResponse(null, { status: 500 })))

    await expect(getAppointmentRequests(1)).rejects.toThrow(
      'GET /api/v1/appointment_requests failed with 500',
    )
  })
})

describe('rejectAppointmentRequest', () => {
  const url = `${API_URL}/api/v1/appointment_requests/:id/reject`
  const [request] = nutritionistRequests.appointment_requests

  it('rejects the request as the nutritionist and returns it', async () => {
    const calls = []
    server.use(
      http.patch(url, ({ request: sent, params }) => {
        calls.push([params.id, sent.headers.get('X-Nutritionist-Id')])
        return HttpResponse.json({ appointment_request: request })
      }),
    )

    await expect(rejectAppointmentRequest(1, 11)).resolves.toEqual(request)
    expect(calls).toEqual([['11', '1']])
  })

  it.each([
    [404, 'Not found'],
    [409, 'This request was already answered.'],
    [422, 'This request has expired.'],
  ])('throws the status and the message of a %i', async (status, error) => {
    server.use(http.patch(url, () => HttpResponse.json({ error }, { status })))

    await expect(rejectAppointmentRequest(1, 11)).rejects.toMatchObject({
      status,
      message: error,
    })
  })

  it('throws with the status when the API fails without a message', async () => {
    server.use(http.patch(url, () => new HttpResponse(null, { status: 500 })))

    await expect(rejectAppointmentRequest(1, 11)).rejects.toMatchObject({
      status: 500,
      message: 'PATCH /api/v1/appointment_requests/11/reject failed with 500',
    })
  })
})

describe('acceptAppointmentRequest', () => {
  const url = `${API_URL}/api/v1/appointment_requests/:id/accept`
  const [request] = nutritionistRequests.appointment_requests

  it('accepts the request as the nutritionist and returns it with the auto-rejected ids', async () => {
    const calls = []
    server.use(
      http.patch(url, ({ request: sent, params }) => {
        calls.push([params.id, sent.headers.get('X-Nutritionist-Id')])
        return HttpResponse.json({
          appointment_request: request,
          auto_rejected_ids: [12, 13],
        })
      }),
    )

    await expect(acceptAppointmentRequest(1, 11)).resolves.toEqual({
      appointmentRequest: request,
      autoRejectedIds: [12, 13],
    })
    expect(calls).toEqual([['11', '1']])
  })

  it.each([
    [404, 'Not found'],
    [409, 'This request was already answered.'],
    [409, 'This time was just taken.'],
    [422, 'This request has expired.'],
  ])('throws the status and the message of a %i', async (status, error) => {
    server.use(http.patch(url, () => HttpResponse.json({ error }, { status })))

    await expect(acceptAppointmentRequest(1, 11)).rejects.toMatchObject({
      status,
      message: error,
    })
  })
})

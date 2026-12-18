import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../test/server.js'
import { createAppointmentRequest } from './appointmentRequests.js'
import { API_URL } from './client.js'
import { ValidationError } from './errors.js'

const input = {
  serviceId: 1,
  startsAt: '2026-12-16T10:30:00+00:00',
  patient: { name: 'Ana Silva', email: 'ana@example.com' },
}

describe('createAppointmentRequest', () => {
  it('posts the request as JSON and returns the created and replaced requests', async () => {
    let body
    server.use(
      http.post(
        `${API_URL}/api/v1/appointment_requests`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json(
            {
              appointment_request: { id: 7, status: 'pending' },
              replaced: {
                nutritionist_id: 2,
                nutritionist_name: 'Rui Almeida',
              },
            },
            { status: 201 },
          )
        },
      ),
    )

    await expect(createAppointmentRequest(input)).resolves.toEqual({
      appointmentRequest: { id: 7, status: 'pending' },
      replaced: { nutritionist_id: 2, nutritionist_name: 'Rui Almeida' },
    })
    expect(body).toEqual({
      service_id: 1,
      starts_at: '2026-12-16T10:30:00+00:00',
      patient: { name: 'Ana Silva', email: 'ana@example.com' },
    })
  })

  it('throws a ValidationError with the field errors on a 422', async () => {
    const errors = { 'patient.name': ["can't be blank"] }
    server.use(
      http.post(`${API_URL}/api/v1/appointment_requests`, () =>
        HttpResponse.json({ errors }, { status: 422 }),
      ),
    )

    const error = await createAppointmentRequest(input).catch((e) => e)

    expect(error).toBeInstanceOf(ValidationError)
    expect(error.errors).toEqual(errors)
  })

  it("throws with the status and the API's message on a 409", async () => {
    const message =
      'Another request for this email was sent at the same time. Please try again.'
    server.use(
      http.post(`${API_URL}/api/v1/appointment_requests`, () =>
        HttpResponse.json({ error: message }, { status: 409 }),
      ),
    )

    const error = await createAppointmentRequest(input).catch((e) => e)

    expect(error).not.toBeInstanceOf(ValidationError)
    expect(error.status).toBe(409)
    expect(error.message).toBe(message)
  })

  it('throws a plain error when the API fails', async () => {
    server.use(
      http.post(
        `${API_URL}/api/v1/appointment_requests`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    )

    const error = await createAppointmentRequest(input).catch((e) => e)

    expect(error).not.toBeInstanceOf(ValidationError)
    expect(error.message).toBe(
      'POST /api/v1/appointment_requests failed with 500',
    )
  })
})

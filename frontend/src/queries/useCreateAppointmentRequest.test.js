import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { API_URL } from '../api/client.js'
import { ValidationError } from '../api/errors.js'
import { queryWrapper } from '../test/render.jsx'
import { server } from '../test/server.js'
import useCreateAppointmentRequest from './useCreateAppointmentRequest'

const url = `${API_URL}/api/v1/appointment_requests`
const input = {
  serviceId: 1,
  startsAt: '2026-12-16T10:30:00+00:00',
  patient: { name: 'Ana Silva', email: 'ana@example.com' },
}

function renderCreate() {
  const onSent = vi.fn()
  const { wrapper } = queryWrapper()
  const { result } = renderHook(() => useCreateAppointmentRequest(onSent), {
    wrapper,
  })
  return { result, onSent }
}

describe('useCreateAppointmentRequest', () => {
  it('hands the sent request to onSent', async () => {
    server.use(
      http.post(url, () =>
        HttpResponse.json(
          { appointment_request: { id: 7 }, replaced: null },
          { status: 201 },
        ),
      ),
    )
    const { result, onSent } = renderCreate()

    act(() => result.current.mutate(input))

    await waitFor(() =>
      expect(onSent).toHaveBeenCalledWith({
        appointmentRequest: { id: 7 },
        replaced: null,
      }),
    )
  })

  it('keeps a validation failure for the form', async () => {
    server.use(
      http.post(url, () =>
        HttpResponse.json(
          { errors: { 'patient.email': ['is invalid'] } },
          { status: 422 },
        ),
      ),
    )
    const { result, onSent } = renderCreate()

    act(() => result.current.mutate(input))

    await waitFor(() =>
      expect(result.current.error).toBeInstanceOf(ValidationError),
    )
    expect(onSent).not.toHaveBeenCalled()
  })
})

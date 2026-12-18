import { act, renderHook, waitFor } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API_URL } from '../api/client.js'
import { queryWrapper } from '../test/render.jsx'
import { nutritionistRequests, server } from '../test/server.js'
import { queryKeys } from './keys'
import useAppointmentRequests from './useAppointmentRequests'

const url = `${API_URL}/api/v1/appointment_requests`

// Any nutritionist's list, page and id echoed back; later pages wait.
function serveAnyone() {
  server.use(
    http.get(url, async ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get('page') ?? 1)
      if (page > 1) await delay(50)
      return HttpResponse.json({
        ...nutritionistRequests,
        nutritionist: { id: request.headers.get('X-Nutritionist-Id') },
        meta: { ...nutritionistRequests.meta, page },
      })
    }),
  )
}

function renderRequests(id, page) {
  const { client, wrapper } = queryWrapper()
  const hook = renderHook(
    (props) => useAppointmentRequests(props.id, props.page),
    { wrapper, initialProps: { id, page } },
  )
  return { client, ...hook }
}

describe('useAppointmentRequests', () => {
  it("loads the nutritionist's requests", async () => {
    const { result } = renderRequests('1', 1)

    await waitFor(() =>
      expect(result.current.data).toEqual(nutritionistRequests),
    )
    expect(result.current.isUnauthorized).toBe(false)
  })

  it('keeps the current page while the next one loads', async () => {
    serveAnyone()
    const { result, rerender } = renderRequests('1', 1)
    await waitFor(() => expect(result.current.data?.meta.page).toBe(1))

    rerender({ id: '1', page: 2 })

    expect(result.current.isPlaceholderData).toBe(true)
    expect(result.current.data.meta.page).toBe(1)
    await waitFor(() => expect(result.current.data.meta.page).toBe(2))
  })

  it("doesn't show one nutritionist's list while another's loads", async () => {
    serveAnyone()
    const { result, rerender } = renderRequests('1', 1)
    await waitFor(() => expect(result.current.data).toBeDefined())

    rerender({ id: '3', page: 2 })

    expect(result.current.isPending).toBe(true)
    expect(result.current.data).toBeUndefined()
    await waitFor(() => expect(result.current.data?.nutritionist.id).toBe('3'))
  })

  it('says when the API answers 401 (no such nutritionist)', async () => {
    const { result } = renderRequests('99', 1)

    await waitFor(() => expect(result.current.isUnauthorized).toBe(true))
  })

  it("refresh refetches the page shown and marks the nutritionist's other pages stale", async () => {
    const pagesFetched = []
    server.use(
      http.get(url, ({ request }) => {
        pagesFetched.push(new URL(request.url).searchParams.get('page') ?? '1')
        return HttpResponse.json(nutritionistRequests)
      }),
    )
    const { client, result, rerender } = renderRequests('1', 1)
    await waitFor(() => expect(result.current.data).toBeDefined())
    rerender({ id: '1', page: 2 })
    await waitFor(() => expect(pagesFetched).toEqual(['1', '2']))

    await act(() => result.current.refresh())

    expect(pagesFetched).toEqual(['1', '2', '2'])
    const pageOne = queryKeys.appointmentRequestsPage('1', 1)
    expect(client.getQueryState(pageOne).isInvalidated).toBe(true)
  })
})

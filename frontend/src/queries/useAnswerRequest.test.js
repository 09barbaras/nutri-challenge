import { act, renderHook, waitFor } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { API_URL } from '../api/client.js'
import { queryWrapper } from '../test/render.jsx'
import { server } from '../test/server.js'
import useAnswerRequest from './useAnswerRequest'

const answerUrl = (action) =>
  `${API_URL}/api/v1/appointment_requests/:id/${action}`

function renderAnswer(requestId = 11) {
  const callbacks = {
    onRejected: vi.fn(),
    onAccepted: vi.fn(),
    onFailed: vi.fn(),
  }
  const { wrapper } = queryWrapper()
  const { result } = renderHook(
    () => useAnswerRequest('1', requestId, callbacks),
    { wrapper },
  )
  return { result, ...callbacks }
}

describe('useAnswerRequest', () => {
  it('rejects the request', async () => {
    const { result, onRejected, onAccepted } = renderAnswer()

    act(() => result.current.reject())

    await waitFor(() => expect(onRejected).toHaveBeenCalledOnce())
    expect(onAccepted).not.toHaveBeenCalled()
  })

  it('accepts the request with the ids the API rejected with it', async () => {
    server.use(
      http.patch(answerUrl('accept'), () =>
        HttpResponse.json({ appointment_request: {}, auto_rejected_ids: [4] }),
      ),
    )
    const { result, onAccepted } = renderAnswer()

    act(() => result.current.accept())

    await waitFor(() =>
      expect(onAccepted).toHaveBeenCalledWith(
        expect.objectContaining({ autoRejectedIds: [4] }),
      ),
    )
  })

  it('names the answer in flight', async () => {
    server.use(
      http.patch(answerUrl('accept'), async () => {
        await delay(50)
        return HttpResponse.json({
          appointment_request: {},
          auto_rejected_ids: [],
        })
      }),
    )
    const { result } = renderAnswer()
    expect(result.current.inFlight).toBeNull()

    act(() => result.current.accept())

    await waitFor(() => expect(result.current.inFlight).toBe('accept'))
    await waitFor(() => expect(result.current.inFlight).toBeNull())
  })

  it('keeps the failure and tells the page', async () => {
    const { result, onFailed } = renderAnswer(404)

    act(() => result.current.reject())

    await waitFor(() => expect(result.current.error?.status).toBe(404))
    expect(onFailed).toHaveBeenCalledOnce()
  })

  it('clears an earlier failure when the other answer is tried', async () => {
    server.use(
      http.patch(answerUrl('reject'), () =>
        HttpResponse.json({ error: 'Gone' }, { status: 409 }),
      ),
    )
    const { result, onAccepted } = renderAnswer()
    act(() => result.current.reject())
    await waitFor(() => expect(result.current.error).not.toBeNull())

    act(() => result.current.accept())

    await waitFor(() => expect(onAccepted).toHaveBeenCalledOnce())
    expect(result.current.error).toBeNull()
  })
})

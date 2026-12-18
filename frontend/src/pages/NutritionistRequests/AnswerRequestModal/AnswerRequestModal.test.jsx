import { fireEvent, screen, waitFor } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { API_URL } from '../../../api/client.js'
import i18n from '../../../i18n'
import { renderWithQuery } from '../../../test/render.jsx'
import { nutritionistRequests, server } from '../../../test/server.js'
import AnswerRequestModal from './AnswerRequestModal'

const urlFor = (action) =>
  `${API_URL}/api/v1/appointment_requests/:id/${action}`
const [request] = nutritionistRequests.appointment_requests

function renderModal(overrides = {}) {
  const props = {
    onAnswered: vi.fn(),
    onFailed: vi.fn(),
    // Records whether the dialog was closed before the parent was told.
    onClose: vi.fn(() => document.querySelector('dialog').open),
  }
  renderWithQuery(
    <AnswerRequestModal
      nutritionistId={1}
      request={{ ...request, ...overrides }}
      {...props}
    />,
  )
  return props
}

const button = (name) => screen.getByRole('button', { name })
const reject = () => button('Reject')
const accept = () => button('Accept')

// The accept endpoint answers with these auto-rejected ids.
function acceptRejecting(autoRejectedIds) {
  server.use(
    http.patch(urlFor('accept'), () =>
      HttpResponse.json({
        appointment_request: request,
        auto_rejected_ids: autoRejectedIds,
      }),
    ),
  )
}

// The modal hands the page a message key (and count), so the toast can
// follow a language switch; this is the text it shows in English.
function toastText(onAnswered) {
  const { key, count } = onAnswered.mock.calls[0][0]
  return i18n.t(key, { count })
}

describe('AnswerRequestModal', () => {
  it('shows who asked, for what and when', () => {
    renderModal()

    expect(
      screen.getByRole('dialog', { name: 'Answer request from Rui Costa' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Rui Costa')).toBeInTheDocument()
    expect(screen.getByText('rui@example.com')).toBeInTheDocument()
    expect(screen.getByText('Follow-up')).toBeInTheDocument()
    expect(screen.getByText('21st December 2025')).toBeInTheDocument()
    expect(screen.getByText('9:30 am – 10:15 am')).toBeInTheDocument()
  })

  it('offers Reject and Accept', () => {
    renderModal()

    expect(reject()).toBeEnabled()
    expect(accept()).toBeEnabled()
  })

  it.each([
    [2, 'Accepting will reject 2 overlapping requests.'],
    [1, 'Accepting will reject 1 overlapping request.'],
  ])(
    'warns that accepting rejects %i overlapping request(s)',
    (count, warning) => {
      renderModal({ overlapping_pending_count: count })

      expect(screen.getByText(warning)).toBeInTheDocument()
    },
  )

  it('gives no warning when nothing overlaps', () => {
    renderModal({ overlapping_pending_count: 0 })

    expect(screen.queryByText(/Accepting will reject/)).not.toBeInTheDocument()
  })

  it('rejects the request, then reports it and closes', async () => {
    const { onAnswered, onClose } = renderModal()

    fireEvent.click(reject())

    await waitFor(() => expect(onAnswered).toHaveBeenCalled())
    expect(toastText(onAnswered)).toBe('Request rejected')
    expect(onClose).toHaveReturnedWith(false)
  })

  it.each([
    [[12, 13], 'Request accepted · 2 overlapping requests rejected'],
    [[12], 'Request accepted · 1 overlapping request rejected'],
    [[], 'Request accepted'],
  ])(
    'accepts the request, then reports %j auto-rejected and closes',
    async (autoRejectedIds, message) => {
      acceptRejecting(autoRejectedIds)
      const { onAnswered, onClose } = renderModal()

      fireEvent.click(accept())

      await waitFor(() => expect(onAnswered).toHaveBeenCalled())
      expect(toastText(onAnswered)).toBe(message)
      expect(onClose).toHaveReturnedWith(false)
    },
  )

  it.each([
    ['reject', 'Reject', 'Rejecting…', 'Accept'],
    ['accept', 'Accept', 'Accepting…', 'Reject'],
  ])(
    'shows that it is answering (%s) and blocks both buttons',
    async (action, name, busy, other) => {
      server.use(http.patch(urlFor(action), () => delay('infinite')))
      renderModal()

      fireEvent.click(button(name))

      expect(await screen.findByRole('button', { name: busy })).toBeDisabled()
      expect(button(other)).toBeDisabled()
    },
  )

  describe.each([
    ['reject', 'Reject'],
    ['accept', 'Accept'],
  ])('when %s fails', (action, name) => {
    it.each([
      [404, 'Not found', 'This request no longer exists.'],
      [
        409,
        'This request was already answered.',
        'This request was already answered.',
      ],
      [422, 'This request has expired.', 'This request has expired.'],
      [500, undefined, 'Something went wrong. Please try again.'],
    ])(
      'on a %i shows why in the modal and refreshes the list',
      async (status, error, message) => {
        server.use(
          http.patch(urlFor(action), () =>
            error
              ? HttpResponse.json({ error }, { status })
              : new HttpResponse(null, { status }),
          ),
        )
        const { onAnswered, onClose, onFailed } = renderModal()

        fireEvent.click(button(name))

        expect(await screen.findByRole('alert')).toHaveTextContent(message)
        expect(onFailed).toHaveBeenCalledOnce()
        expect(onAnswered).not.toHaveBeenCalled()
        expect(onClose).not.toHaveBeenCalled()
        expect(button(name)).toBeEnabled()
      },
    )
  })

  it('clears a failed reject once Accept works', async () => {
    server.use(
      http.patch(urlFor('reject'), () =>
        HttpResponse.json({ error: 'Not found' }, { status: 404 }),
      ),
    )
    acceptRejecting([])
    const { onAnswered } = renderModal()
    fireEvent.click(reject())
    await screen.findByRole('alert')

    fireEvent.click(accept())

    await waitFor(() => expect(onAnswered).toHaveBeenCalledOnce())
    expect(toastText(onAnswered)).toBe('Request accepted')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('on a 409 taken time shows it in the modal', async () => {
    server.use(
      http.patch(urlFor('accept'), () =>
        HttpResponse.json(
          { error: 'This time was just taken.' },
          { status: 409 },
        ),
      ),
    )
    renderModal()

    fireEvent.click(accept())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This time was just taken.',
    )
  })
})

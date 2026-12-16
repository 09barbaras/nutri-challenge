import { fireEvent, screen, waitFor } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { API_URL } from '../../api/client.js'
import { renderWithQuery } from '../../test/render.jsx'
import { nutritionistRequests, server } from '../../test/server.js'
import AnswerRequestModal from '../AnswerRequestModal'

const url = `${API_URL}/api/v1/appointment_requests/:id/reject`
const [request] = nutritionistRequests.appointment_requests

function renderModal() {
  const props = {
    onAnswered: vi.fn(),
    onFailed: vi.fn(),
    // Records whether the dialog was closed before the parent was told.
    onClose: vi.fn(() => document.querySelector('dialog').open),
  }
  renderWithQuery(
    <AnswerRequestModal nutritionistId={1} request={request} {...props} />,
  )
  return props
}

const reject = () => screen.getByRole('button', { name: 'Reject' })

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

  it('offers Reject, and Accept only once it exists (F3.4)', () => {
    renderModal()

    expect(reject()).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Accept' })).toBeDisabled()
  })

  it('rejects the request, then reports it and closes', async () => {
    const { onAnswered, onClose } = renderModal()

    fireEvent.click(reject())

    await waitFor(() =>
      expect(onAnswered).toHaveBeenCalledWith('Request rejected'),
    )
    expect(onClose).toHaveReturnedWith(false)
  })

  it('shows that it is rejecting and blocks a second click', async () => {
    server.use(http.patch(url, () => delay('infinite')))
    renderModal()

    fireEvent.click(reject())

    expect(
      await screen.findByRole('button', { name: 'Rejecting…' }),
    ).toBeDisabled()
  })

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
        http.patch(url, () =>
          error
            ? HttpResponse.json({ error }, { status })
            : new HttpResponse(null, { status }),
        ),
      )
      const { onAnswered, onClose, onFailed } = renderModal()

      fireEvent.click(reject())

      expect(await screen.findByRole('alert')).toHaveTextContent(message)
      expect(onFailed).toHaveBeenCalledOnce()
      expect(onAnswered).not.toHaveBeenCalled()
      expect(onClose).not.toHaveBeenCalled()
      expect(reject()).toBeEnabled()
    },
  )
})

import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  url,
  atLisbonMorning,
  created,
  dayButton,
  fill,
  renderModal,
  respondWith,
  submit,
  timeSelect,
} from '../../../test/appointmentModal.jsx'
import { server } from '../../../test/server.js'

// Sending the request: what goes to the API, the success screen, and
// how each failure shows.

const sentHeading = () =>
  screen.findByRole('heading', { name: 'Request sent to Ana Rodrigues' })

async function send(fields) {
  const user = userEvent.setup()
  renderModal()
  await fill(user, fields)
  await submit(user)
}

describe('AppointmentModal: sending', () => {
  atLisbonMorning()

  it('sends the service, the Lisbon start time and the patient', async () => {
    const sent = created()

    await send()

    await sentHeading()
    expect(sent()).toEqual({
      service_id: 5,
      starts_at: '2026-12-16T10:30:00+00:00',
      patient: { name: 'Ana Silva', email: 'ana@example.com' },
    })
  })

  it('shows the success screen with the service, time and email', async () => {
    created()

    await send()

    await sentHeading()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Follow-up · Wed, 16 Dec 2026 at 10:30')
    expect(dialog).toHaveTextContent(
      "We'll email you at ana@example.com when it's answered.",
    )
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(dialog).not.toHaveTextContent('This replaces')
  })

  describe('when the request replaced a pending one', () => {
    const replaced = (nutritionistId, name) => ({
      nutritionist_id: nutritionistId,
      nutritionist_name: name,
      starts_at: '2026-12-15T09:00:00+00:00',
    })

    it('names the other nutritionist and the old time', async () => {
      created({ replaced: replaced(2, 'Rui Almeida') })

      await send()

      await sentHeading()
      expect(screen.getByRole('dialog')).toHaveTextContent(
        'This replaces your pending request with Rui Almeida (Tue, 15 Dec at 09:00).',
      )
    })

    it('says "previous" for the same nutritionist', async () => {
      created({ replaced: replaced(1, 'Ana Rodrigues') })

      await send()

      await sentHeading()
      expect(screen.getByRole('dialog')).toHaveTextContent(
        'This replaces your previous pending request (Tue, 15 Dec at 09:00).',
      )
    })
  })

  it('disables the button while sending', async () => {
    let release
    server.use(
      http.post(url, async () => {
        await new Promise((resolve) => (release = resolve))
        return HttpResponse.json({ errors: {} }, { status: 422 })
      }),
    )

    await send()

    const button = await screen.findByRole('button', { name: 'Sending…' })
    expect(button).toBeDisabled()
    release()
    await screen.findByRole('button', { name: 'Request appointment' })
  })

  it('shows 422 errors under their fields, marked invalid, keeping the values', async () => {
    respondWith(422, {
      errors: {
        'patient.name': ["can't be blank"],
        'patient.email': ['is invalid'],
        starts_at: ['must be on a weekday'],
      },
    })

    await send({ name: '', email: 'nope' })

    const name = screen.getByLabelText('Name')
    const email = screen.getByLabelText('Email')
    await waitFor(() =>
      expect(name).toHaveAccessibleDescription("Name can't be blank"),
    )
    expect(email).toHaveAccessibleDescription('Email is invalid')
    expect(timeSelect()).toHaveAccessibleDescription(
      'Date and time must be on a weekday',
    )
    for (const field of [name, email, timeSelect()]) {
      expect(field).toBeInvalid()
    }
    expect(email).toHaveValue('nope')
    expect(dayButton('December 16th')).toHaveAccessibleName(/selected/)
    expect(timeSelect()).toHaveValue('10:30')
  })

  it('sends no start time without a date, and shows the error under it', async () => {
    const sent = respondWith(422, { errors: { starts_at: ["can't be blank"] } })

    await send({ day: null })

    await waitFor(() =>
      expect(timeSelect()).toHaveAccessibleDescription(
        "Date and time can't be blank",
      ),
    )
    expect(sent().starts_at).toBeNull()
    expect(timeSelect()).toBeInvalid()
    expect(screen.getByLabelText('Name')).toBeValid()
  })

  it('shows a taken time as a full sentence under the time', async () => {
    const taken = 'This time is no longer available. Please pick another.'
    respondWith(422, { errors: { starts_at: [taken] } })

    await send()

    await waitFor(() => expect(timeSelect()).toHaveAccessibleDescription(taken))
    expect(timeSelect()).toHaveValue('10:30')
    expect(screen.getByLabelText('Name')).toHaveValue('Ana Silva')
  })

  it('shows a general message when the service is gone', async () => {
    respondWith(422, { errors: { service_id: ['does not exist'] } })

    await send()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This service is no longer available.',
    )
  })

  it('shows a general message when the request fails', async () => {
    server.use(http.post(url, () => new HttpResponse(null, { status: 500 })))

    await send()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again.',
    )
  })

  it("shows the API's message on a 409 and keeps the values", async () => {
    const message =
      'Another request for this email was sent at the same time. Please try again.'
    respondWith(409, { error: message })

    await send()

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByLabelText('Name')).toHaveValue('Ana Silva')
    expect(screen.getByLabelText('Email')).toHaveValue('ana@example.com')
  })
})

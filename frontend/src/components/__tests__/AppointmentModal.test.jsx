import { fireEvent, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AppointmentModal from '../AppointmentModal'
import { API_URL } from '../../api/client.js'
import { renderWithQuery } from '../../test/render.jsx'
import { server } from '../../test/server.js'

const nutritionist = { id: 1, name: 'Ana Rodrigues' }
const service = {
  id: 5,
  name: 'Follow-up',
  price_cents: 3000,
  currency: 'EUR',
  duration_minutes: 30,
  location: {
    name: 'Clínica Nutri Braga',
    address: 'Avenida da Liberdade 120',
    city: 'Braga',
  },
}
const ENDPOINT = `${API_URL}/api/v1/appointment_requests`

function renderModal(onClose = vi.fn()) {
  renderWithQuery(
    <AppointmentModal
      nutritionist={nutritionist}
      service={service}
      onClose={onClose}
    />,
  )
  return onClose
}

// Calendar days are buttons labelled like "Wednesday, December 16th, 2026".
const dayButton = (label) =>
  screen.getByRole('button', { name: new RegExp(`${label}, 2026`) })
const pickDay = (label) => fireEvent.click(dayButton(label))
const timeSelect = () => screen.getByLabelText('Time')
const timeOptions = () => [...timeSelect().options].map((o) => o.textContent)

function fill({
  name = 'Ana Silva',
  email = 'ana@example.com',
  day = 'December 16th',
  time = '10:30',
} = {}) {
  const set = (label, value) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  set('Name', name)
  set('Email', email)
  pickDay(day)
  set('Time', time)
}

const submit = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Request appointment' }))

function respondWith(status, body) {
  let sent
  server.use(
    http.post(ENDPOINT, async ({ request }) => {
      sent = await request.json()
      return HttpResponse.json(body, { status })
    }),
  )
  return () => sent
}

describe('AppointmentModal', () => {
  // Tuesday 15 December 2026, 10:07 in Lisbon. Only Date is faked, so
  // MSW and React Query keep their real timers.
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-12-15T10:07:00Z'),
    })
  })
  afterEach(() => vi.useRealTimers())

  it('opens as a modal dialog naming the nutritionist', () => {
    renderModal()

    const dialog = screen.getByRole('dialog', {
      name: 'Request an appointment with Ana Rodrigues',
    })
    expect(dialog).toHaveAttribute('open')
  })

  it("shows the selected service's name, price and location", () => {
    renderModal()

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Follow-up')
    expect(dialog).toHaveTextContent('€30.00')
    expect(dialog).toHaveTextContent(
      'Clínica Nutri Braga, Avenida da Liberdade 120, Braga',
    )
  })

  it('offers 30-minute times from 09:00 that end by 19:00', () => {
    renderModal() // a 30-minute service
    pickDay('December 16th')

    const options = [...timeSelect().options]
    expect(options[0]).toHaveTextContent('Select a time')
    expect(options[0]).toHaveValue('')
    const times = options.slice(1).map((option) => option.value)
    expect(times[0]).toBe('09:00')
    expect(times[1]).toBe('09:30')
    expect(times.at(-1)).toBe('18:30')
    expect(times).toHaveLength(20)
  })

  it('stops earlier for a longer service', () => {
    renderWithQuery(
      <AppointmentModal
        nutritionist={nutritionist}
        service={{ ...service, duration_minutes: 75 }}
        onClose={vi.fn()}
      />,
    )
    pickDay('December 16th')

    const options = [...timeSelect().options]
    expect(options.at(-1).value).toBe('17:30') // 17:30 + 75 min = 18:45
  })

  it('disables weekends and past days', () => {
    renderModal()

    expect(dayButton('December 19th')).toBeDisabled() // Saturday
    expect(dayButton('December 20th')).toBeDisabled() // Sunday
    expect(dayButton('December 14th')).toBeDisabled() // yesterday
    expect(dayButton('December 15th')).toBeEnabled() // today
    expect(dayButton('December 16th')).toBeEnabled()
    expect(
      screen.getByRole('button', { name: /previous month/i }),
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('asks for a date before offering times', () => {
    renderModal()

    expect(timeSelect()).toBeDisabled()
    expect(timeOptions()).toEqual(['Pick a date first'])

    pickDay('December 16th')

    expect(timeSelect()).toBeEnabled()
    expect(timeOptions()[0]).toBe('Select a time')
  })

  it('offers only the times still ahead today', () => {
    renderModal()

    pickDay('December 15th')

    expect(timeOptions().slice(0, 3)).toEqual([
      'Select a time',
      '10:30',
      '11:00',
    ])
  })

  it('says so when no time is left today', () => {
    vi.setSystemTime(new Date('2026-12-15T18:45:00Z'))
    renderModal()

    pickDay('December 15th')

    expect(timeOptions()).toEqual(['No times left today'])
    expect(timeSelect()).toBeDisabled()
  })

  it('clears a time that the new day no longer offers', () => {
    renderModal()
    pickDay('December 16th')
    fireEvent.change(timeSelect(), { target: { value: '09:00' } })

    pickDay('December 15th')

    expect(timeSelect()).toHaveValue('')
  })

  it('keeps a time that the new day also offers', () => {
    renderModal()
    pickDay('December 16th')
    fireEvent.change(timeSelect(), { target: { value: '15:00' } })

    pickDay('December 17th')

    expect(timeSelect()).toHaveValue('15:00')
  })

  it('marks every field as required', () => {
    renderModal()

    for (const label of ['Name', 'Email', 'Time']) {
      expect(screen.getByLabelText(label)).toBeRequired()
    }
  })

  it('sends the service, the Lisbon start time and the patient', async () => {
    const sent = respondWith(201, {
      appointment_request: {
        id: 9,
        starts_at: '2026-12-16T10:30:00+00:00',
        patient: { name: 'Ana Silva', email: 'ana@example.com' },
      },
    })
    renderModal()

    fill()
    submit()

    await screen.findByRole('heading', {
      name: 'Request sent to Ana Rodrigues',
    })
    expect(sent()).toEqual({
      service_id: 5,
      starts_at: '2026-12-16T10:30:00+00:00',
      patient: { name: 'Ana Silva', email: 'ana@example.com' },
    })
  })

  it('shows the success screen with the service, time and email', async () => {
    respondWith(201, {
      appointment_request: {
        id: 9,
        starts_at: '2026-12-16T10:30:00+00:00',
        patient: { name: 'Ana Silva', email: 'ana@example.com' },
      },
    })
    renderModal()

    fill()
    submit()

    await screen.findByRole('heading', {
      name: 'Request sent to Ana Rodrigues',
    })
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Follow-up · Wed, 16 Dec 2026 at 10:30')
    expect(dialog).toHaveTextContent(
      "We'll email you at ana@example.com when it's answered.",
    )
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(dialog).not.toHaveTextContent('This replaces')
  })

  describe('when the request replaced a pending one', () => {
    const sendReplacing = async (replaced) => {
      respondWith(201, {
        appointment_request: {
          id: 9,
          starts_at: '2026-12-16T10:30:00+00:00',
          patient: { name: 'Ana Silva', email: 'ana@example.com' },
        },
        replaced,
      })
      renderModal()
      fill()
      submit()
      await screen.findByRole('heading', {
        name: 'Request sent to Ana Rodrigues',
      })
    }

    it('names the other nutritionist and the old time', async () => {
      await sendReplacing({
        nutritionist_id: 2,
        nutritionist_name: 'Rui Almeida',
        starts_at: '2026-12-15T09:00:00+00:00',
      })

      expect(screen.getByRole('dialog')).toHaveTextContent(
        'This replaces your pending request with Rui Almeida (Tue, 15 Dec at 09:00).',
      )
    })

    it('says "previous" for the same nutritionist', async () => {
      await sendReplacing({
        nutritionist_id: 1,
        nutritionist_name: 'Ana Rodrigues',
        starts_at: '2026-12-15T09:00:00+00:00',
      })

      expect(screen.getByRole('dialog')).toHaveTextContent(
        'This replaces your previous pending request (Tue, 15 Dec at 09:00).',
      )
    })
  })

  it('disables the button while sending', async () => {
    let release
    server.use(
      http.post(ENDPOINT, async () => {
        await new Promise((resolve) => (release = resolve))
        return HttpResponse.json({ errors: {} }, { status: 422 })
      }),
    )
    renderModal()

    fill()
    submit()

    const button = await screen.findByRole('button', { name: 'Sending…' })
    expect(button).toBeDisabled()
    release()
    await screen.findByRole('button', { name: 'Request appointment' })
  })

  it('shows 422 errors under their fields and keeps the values', async () => {
    respondWith(422, {
      errors: {
        'patient.name': ["can't be blank"],
        'patient.email': ['is invalid'],
        starts_at: ['must be on a weekday'],
      },
    })
    renderModal()

    fill({ name: '', email: 'nope' })
    submit()

    await waitFor(() =>
      expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(
        "Name can't be blank",
      ),
    )
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Email is invalid',
    )
    expect(timeSelect()).toHaveAccessibleDescription(
      'Date and time must be on a weekday',
    )
    expect(screen.getByLabelText('Email')).toHaveValue('nope')
    expect(dayButton('December 16th')).toHaveAccessibleName(/selected/)
    expect(timeSelect()).toHaveValue('10:30')
  })

  it('shows a taken time as a full sentence under the time', async () => {
    respondWith(422, {
      errors: {
        starts_at: ['This time is no longer available. Please pick another.'],
      },
    })
    renderModal()

    fill()
    submit()

    await waitFor(() =>
      expect(timeSelect()).toHaveAccessibleDescription(
        'This time is no longer available. Please pick another.',
      ),
    )
    expect(timeSelect()).toHaveValue('10:30')
    expect(screen.getByLabelText('Name')).toHaveValue('Ana Silva')
  })

  it('shows a general message when the service is gone', async () => {
    respondWith(422, { errors: { service_id: ['does not exist'] } })
    renderModal()

    fill()
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This service is no longer available.',
    )
  })

  it('shows a general message when the request fails', async () => {
    server.use(
      http.post(ENDPOINT, () => new HttpResponse(null, { status: 500 })),
    )
    renderModal()

    fill()
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again.',
    )
  })

  it("shows the API's message on a 409 and keeps the values", async () => {
    respondWith(409, {
      error:
        'Another request for this email was sent at the same time. Please try again.',
    })
    renderModal()

    fill()
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Another request for this email was sent at the same time. Please try again.',
    )
    expect(screen.getByLabelText('Name')).toHaveValue('Ana Silva')
    expect(screen.getByLabelText('Email')).toHaveValue('ana@example.com')
  })

  // The dialog must be closed before the parent unmounts it: closing is
  // what makes the browser hand focus back to the button that opened it.
  function closeSpy() {
    const states = []
    const onClose = vi.fn(() =>
      states.push(document.querySelector('dialog').open),
    )
    return { onClose, states }
  }

  // jsdom fires "cancel" but doesn't close; a browser closes unless the
  // event is cancelled.
  function pressEscape(dialog) {
    const cancel = new Event('cancel', { cancelable: true })
    dialog.dispatchEvent(cancel)
    if (!cancel.defaultPrevented) dialog.close()
  }

  it('closes on Escape, closing the dialog first', () => {
    const { onClose, states } = closeSpy()
    renderModal(onClose)

    pressEscape(screen.getByRole('dialog'))

    expect(states).toEqual([false])
  })

  it('closes on a click on the backdrop, not inside the dialog', () => {
    const { onClose, states } = closeSpy()
    renderModal(onClose)

    fireEvent.click(screen.getByLabelText('Name'))
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('dialog'))
    expect(states).toEqual([false])
  })

  it('closes with the Close button, closing the dialog first', () => {
    const { onClose, states } = closeSpy()
    renderModal(onClose)

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(states).toEqual([false])
  })
})

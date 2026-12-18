import { fireEvent, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, vi } from 'vitest'
import { API_URL } from '../api/client.js'
import AppointmentModal from '../pages/Search/AppointmentModal/AppointmentModal'
import { renderWithQuery } from './render.jsx'
import { server } from './server.js'

// Shared by the AppointmentModal test files.

export const nutritionist = { id: 1, name: 'Ana Rodrigues' }
export const service = {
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
export const url = `${API_URL}/api/v1/appointment_requests`

// Tuesday 15 December 2026, 10:07 in Lisbon. Only Date is faked, so
// MSW, React Query and user-event keep their real timers.
export function atLisbonMorning() {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-12-15T10:07:00Z'),
    })
  })
  afterEach(() => vi.useRealTimers())
}

export function renderModal({ onClose = vi.fn(), ...serviceChanges } = {}) {
  renderWithQuery(
    <AppointmentModal
      nutritionist={nutritionist}
      service={{ ...service, ...serviceChanges }}
      onClose={onClose}
    />,
  )
  return onClose
}

// Calendar days are buttons labelled like "Wednesday, December 16th, 2026".
export const dayButton = (label) =>
  screen.getByRole('button', { name: new RegExp(`${label}, 2026`) })
export const pickDay = (label) => fireEvent.click(dayButton(label))
export const timeSelect = () => screen.getByLabelText('Time')
export const timeOptions = () =>
  [...timeSelect().options].map((o) => o.textContent)

// Fills the form as a patient would; a blank value (or day: null) is
// left untouched.
export async function fill(
  user,
  {
    name = 'Ana Silva',
    email = 'ana@example.com',
    day = 'December 16th',
    time = '10:30',
  } = {},
) {
  if (name) await user.type(screen.getByLabelText('Name'), name)
  if (email) await user.type(screen.getByLabelText('Email'), email)
  if (day) {
    await user.click(dayButton(day))
    await user.selectOptions(timeSelect(), time)
  }
}

export const submit = (user) =>
  user.click(screen.getByRole('button', { name: 'Request appointment' }))

// Answers the next POST with `body`; the returned function gives what
// was sent.
export function respondWith(status, body) {
  let sent
  server.use(
    http.post(url, async ({ request }) => {
      sent = await request.json()
      return HttpResponse.json(body, { status })
    }),
  )
  return () => sent
}

// A 201 for Ana Silva on Wed 16 Dec at 10:30, with `extra` in the body.
export const created = (extra = {}) =>
  respondWith(201, {
    appointment_request: {
      id: 9,
      starts_at: '2026-12-16T10:30:00+00:00',
      patient: { name: 'Ana Silva', email: 'ana@example.com' },
    },
    ...extra,
  })

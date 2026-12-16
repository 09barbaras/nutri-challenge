import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { API_URL } from '../api/client.js'

export const nutritionists = [
  {
    id: 1,
    name: 'Ana Rodrigues',
    title: 'Dietitian',
    license_number: '2963N',
    avatar_url: `${API_URL}/avatars/avatar-02.svg`,
    services: [
      {
        id: 1,
        name: 'First appointment',
        price_cents: 4500,
        currency: 'EUR',
        duration_minutes: 60,
        location: {
          name: 'Clínica Nutri Braga',
          address: 'Avenida da Liberdade 120',
          city: 'Braga',
        },
      },
    ],
  },
  {
    id: 2,
    name: 'Rui Almeida',
    title: 'Nutritionist',
    license_number: '2210N',
    avatar_url: null,
    services: [
      {
        id: 2,
        name: 'Sports nutrition',
        price_cents: 6000,
        currency: 'EUR',
        duration_minutes: 75,
        location: {
          name: null,
          address: 'Rua Nova de Santa Cruz 210',
          city: 'Braga',
        },
      },
    ],
  },
]

// Pagination meta for a single page holding `count` nutritionists.
export function onePage(count) {
  return { page: 1, pages: 1, count, series: [{ current: 1 }] }
}

// GET /api/v1/nutritionists/picker: one busy nutritionist, one with none.
export const pickerNutritionists = [
  {
    id: 1,
    name: 'Ana Rodrigues',
    title: 'Dietitian',
    pending_count: 2,
    avatar_url: `${API_URL}/avatars/avatar-02.svg`,
  },
  {
    id: 2,
    name: 'Rui Almeida',
    title: 'Nutritionist',
    pending_count: 0,
    avatar_url: null,
  },
]

// GET /api/v1/appointment_requests as nutritionist 1: one page of two.
export const nutritionistRequests = {
  nutritionist: { id: 1, name: 'Ana Rodrigues' },
  appointment_requests: [
    {
      id: 11,
      starts_at: '2025-12-21T09:30:00+00:00',
      ends_at: '2025-12-21T10:15:00+00:00',
      patient: { name: 'Rui Costa', email: 'rui@example.com' },
      service: { id: 3, name: 'Follow-up' },
      overlapping_pending_count: 2,
    },
    {
      id: 12,
      starts_at: '2025-12-22T14:00:00+00:00',
      ends_at: '2025-12-22T15:00:00+00:00',
      patient: { name: 'Marta Sousa', email: 'marta@example.com' },
      service: { id: 1, name: 'First appointment' },
      overlapping_pending_count: 0,
    },
  ],
  meta: onePage(2),
}

// Default handlers; a test overrides one with server.use(...).
export const server = setupServer(
  http.get(`${API_URL}/api/v1/nutritionists`, () =>
    HttpResponse.json({ nutritionists, meta: onePage(2) }),
  ),
  http.get(`${API_URL}/api/v1/nutritionists/picker`, () =>
    HttpResponse.json({ nutritionists: pickerNutritionists }),
  ),
  // Acting as nutritionist 1 (X-Nutritionist-Id) lists their requests; any
  // other id is unknown, like signing in as no one (401).
  http.get(`${API_URL}/api/v1/appointment_requests`, ({ request }) =>
    request.headers.get('X-Nutritionist-Id') === '1'
      ? HttpResponse.json(nutritionistRequests)
      : HttpResponse.json({ error: 'Unauthorized' }, { status: 401 }),
  ),
  // Nutritionist 1 rejects one of their requests; anyone else is unknown.
  http.patch(
    `${API_URL}/api/v1/appointment_requests/:id/reject`,
    ({ request, params }) => {
      if (request.headers.get('X-Nutritionist-Id') !== '1') {
        return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      const rejected = nutritionistRequests.appointment_requests.find(
        ({ id }) => String(id) === params.id,
      )
      return rejected
        ? HttpResponse.json({ appointment_request: rejected })
        : HttpResponse.json({ error: 'Not found' }, { status: 404 })
    },
  ),
  // Same rules for accepting; nothing overlaps unless a test says so.
  http.patch(
    `${API_URL}/api/v1/appointment_requests/:id/accept`,
    ({ request, params }) => {
      if (request.headers.get('X-Nutritionist-Id') !== '1') {
        return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      const accepted = nutritionistRequests.appointment_requests.find(
        ({ id }) => String(id) === params.id,
      )
      return accepted
        ? HttpResponse.json({
            appointment_request: accepted,
            auto_rejected_ids: [],
          })
        : HttpResponse.json({ error: 'Not found' }, { status: 404 })
    },
  ),
)

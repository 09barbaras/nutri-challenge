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

// Default handlers; a test overrides one with server.use(...).
export const server = setupServer(
  http.get(`${API_URL}/api/v1/nutritionists`, () =>
    HttpResponse.json({ nutritionists, meta: onePage(2) }),
  ),
  http.get(`${API_URL}/api/v1/nutritionists/picker`, () =>
    HttpResponse.json({ nutritionists: pickerNutritionists }),
  ),
)

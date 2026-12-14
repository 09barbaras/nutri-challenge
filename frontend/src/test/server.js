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
  },
  {
    id: 2,
    name: 'Rui Almeida',
    title: 'Nutritionist',
    license_number: '2210N',
    avatar_url: null,
  },
]

// Default handlers; a test overrides one with server.use(...).
export const server = setupServer(
  http.get(`${API_URL}/api/v1/nutritionists`, () =>
    HttpResponse.json({ nutritionists }),
  ),
)

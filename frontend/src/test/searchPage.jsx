import { fireEvent, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { useLocation, useNavigate } from 'react-router'
import { API_URL } from '../api/client.js'
import { nutritionists, onePage, server } from './server.js'

// Shared by the SearchPage test files.

export const url = `${API_URL}/api/v1/nutritionists`

// The browser's back button.
export function Back() {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Back
    </button>
  )
}

// Shows the router's current search string, so tests can read the URL.
export function Search() {
  return <output data-testid="url-search">{useLocation().search}</output>
}

// Records the ?<name>= each API request sent (null when absent).
export function recordParam(name) {
  const values = []
  server.use(
    http.get(url, ({ request }) => {
      values.push(new URL(request.url).searchParams.get(name))
      return HttpResponse.json({ nutritionists, meta: onePage(2) })
    }),
  )
  return values
}

// Serves page `page` of 3, recording the ?page= each request sent.
export function recordPages() {
  const pages = []
  server.use(
    http.get(url, ({ request }) => {
      const sent = new URL(request.url).searchParams.get('page')
      pages.push(sent)
      const page = Number(sent ?? 1)
      const series = [1, 2, 3].map((n) => (n === page ? { current: n } : n))
      return HttpResponse.json({
        nutritionists: page <= 3 ? nutritionists : [],
        meta: { page, pages: 3, count: 12, series },
      })
    }),
  )
  return pages
}

export const noOne = { nutritionists: [], meta: onePage(0) }

export const notFound =
  'We couldn’t find “Atlantis”. Showing results near Braga.'

export function searchFor(term, location) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Name or service' }), {
    target: { value: term },
  })
  if (location !== undefined) {
    fireEvent.change(screen.getByRole('searchbox', { name: 'Location' }), {
      target: { value: location },
    })
  }
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
}

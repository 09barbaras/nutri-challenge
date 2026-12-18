import { http, HttpResponse } from 'msw'
import { Link, Route, Routes, useLocation } from 'react-router'
import { API_URL } from '../api/client.js'
import NutritionistRequestsPage from '../pages/NutritionistRequests/NutritionistRequestsPage'
import { renderWithQuery } from './render.jsx'
import { nutritionistRequests, server } from './server.js'

// Shared by the NutritionistRequestsPage test files.

export const url = `${API_URL}/api/v1/appointment_requests`
export const [first, second] = nutritionistRequests.appointment_requests

export function Search() {
  return (
    <>
      <output data-testid="url-search">{useLocation().search}</output>
      <Link to="/nutritionists/3/requests">Go to nutritionist 3</Link>
    </>
  )
}

export function renderPage(route = '/nutritionists/1/requests') {
  return renderWithQuery(
    <Routes>
      <Route
        path="/nutritionists/:id/requests"
        element={
          <>
            <NutritionistRequestsPage />
            <Search />
          </>
        }
      />
    </Routes>,
    { route },
  )
}

// Serves page `page` of `pages`, 3 requests per full page.
export function servePages(pages) {
  server.use(
    http.get(url, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get('page') ?? 1)
      const series = Array.from({ length: pages }, (_, i) =>
        i + 1 === page ? { current: i + 1 } : i + 1,
      )
      return HttpResponse.json({
        ...nutritionistRequests,
        appointment_requests:
          page <= pages ? [{ ...first, id: page * 10 }] : [],
        meta: { page, pages, count: pages, series },
      })
    }),
  )
}

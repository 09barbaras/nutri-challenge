import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { Link, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { API_URL } from '../../api/client.js'
import { renderWithQuery } from '../../test/render.jsx'
import { nutritionistRequests, server } from '../../test/server.js'
import NutritionistRequestsPage from '../NutritionistRequestsPage'

const url = `${API_URL}/api/v1/appointment_requests`
const [first, second] = nutritionistRequests.appointment_requests

function Search() {
  return (
    <>
      <output data-testid="url-search">{useLocation().search}</output>
      <Link to="/nutritionists/3/requests">Go to nutritionist 3</Link>
    </>
  )
}

function renderPage(route = '/nutritionists/1/requests') {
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
function servePages(pages) {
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

describe('NutritionistRequestsPage', () => {
  it('shows whose requests these are, with a way to switch', async () => {
    renderPage()

    expect(await screen.findByText('Ana Rodrigues')).toBeInTheDocument()
    expect(screen.getByText(/viewing as/i)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Switch nutritionist' }),
    ).toHaveAttribute('href', '/nutritionists')
  })

  it("shows the mockup's panel title and subtitle", async () => {
    renderPage()

    expect(
      screen.getByRole('heading', { name: 'Pending Requests' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Accept or reject new pending requests'),
    ).toBeInTheDocument()
  })

  it('shows a card per request and a skeleton in the empty slot', async () => {
    renderPage()

    expect(await screen.findByText(first.patient.name)).toBeInTheDocument()
    expect(screen.getByText(second.patient.name)).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.getAllByTestId('request-skeleton')).toHaveLength(1)
  })

  it('offers request history as coming soon', () => {
    renderPage()

    const history = screen.getByRole('button', { name: 'Request history' })
    expect(history).toHaveAttribute('aria-disabled', 'true')
    expect(history).toHaveAccessibleDescription('Coming soon')
  })

  it('pages with the arrows, disabled at the ends', async () => {
    servePages(3)
    renderPage('/nutritionists/1/requests?page=2')

    await screen.findByText(first.patient.name)
    expect(screen.getByRole('link', { name: 'Previous page' })).toHaveAttribute(
      'href',
      '/nutritionists/1/requests',
    )
    fireEvent.click(screen.getByRole('link', { name: 'Next page' }))

    expect(await screen.findByTestId('url-search')).toHaveTextContent('?page=3')
    expect(
      await screen.findByLabelText('Next page', {
        selector: '[aria-disabled]',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Previous page' })).toHaveAttribute(
      'href',
      '/nutritionists/1/requests?page=2',
    )
  })

  it('disables both arrows on a single page', async () => {
    renderPage()

    await screen.findByText(first.patient.name)
    expect(screen.queryByRole('link', { name: /page/ })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Previous page')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(screen.getByLabelText('Next page')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('goes to the last page when ?page= is past it', async () => {
    servePages(2)
    renderPage('/nutritionists/1/requests?page=5')

    await waitFor(() =>
      expect(screen.getByTestId('url-search')).toHaveTextContent('?page=2'),
    )
  })

  it('says when there are no pending requests', async () => {
    server.use(
      http.get(url, () =>
        HttpResponse.json({
          ...nutritionistRequests,
          appointment_requests: [],
          meta: { page: 1, pages: 1, count: 0, series: [{ current: 1 }] },
        }),
      ),
    )
    renderPage()

    expect(await screen.findByText('No pending requests')).toBeInTheDocument()
    expect(screen.getAllByTestId('request-skeleton')).toHaveLength(3)
  })

  it("doesn't show the previous nutritionist's requests while another loads", async () => {
    server.use(
      http.get(url, async ({ request }) => {
        if (request.headers.get('X-Nutritionist-Id') === '3')
          await delay('infinite')
        return HttpResponse.json(nutritionistRequests)
      }),
    )
    renderPage()
    await screen.findByText(first.patient.name)

    fireEvent.click(screen.getByRole('link', { name: 'Go to nutritionist 3' }))

    expect(
      await screen.findByRole('region', { name: 'Loading requests' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(first.patient.name)).not.toBeInTheDocument()
    expect(screen.queryByText(/viewing as/i)).not.toBeInTheDocument()
  })

  it('shows skeleton cards while loading', () => {
    server.use(
      http.get(url, async () => {
        await delay('infinite')
      }),
    )
    renderPage()

    const loading = screen.getByRole('region', { name: 'Loading requests' })
    expect(loading).toHaveAttribute('aria-busy', 'true')
    expect(within(loading).getAllByTestId('request-skeleton')).toHaveLength(3)
  })

  it('asks to log in, by impersonating a nutritionist, when the API says unauthorized', async () => {
    renderPage('/nutritionists/99/requests')

    expect(
      await screen.findByRole('heading', { name: 'Log in to manage requests' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'There is no real login here: pick a nutritionist to act as.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Impersonate a nutritionist' }),
    ).toHaveAttribute('href', '/nutritionists')
  })

  it('offers a retry when the API fails', async () => {
    let calls = 0
    server.use(
      http.get(url, () => {
        calls += 1
        return calls === 1
          ? new HttpResponse(null, { status: 500 })
          : HttpResponse.json(nutritionistRequests)
      }),
    )
    renderPage()

    expect(
      await screen.findByText('Something went wrong loading requests.'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText(first.patient.name)).toBeInTheDocument()
  })

  describe('answering a request', () => {
    const rejectUrl = `${API_URL}/api/v1/appointment_requests/:id/reject`

    // The list as the API holds it: rejecting removes the request.
    function serveRejectable() {
      let requests = nutritionistRequests.appointment_requests
      let lists = 0
      server.use(
        http.get(url, () => {
          lists += 1
          return HttpResponse.json({
            ...nutritionistRequests,
            appointment_requests: requests,
          })
        }),
        http.patch(rejectUrl, ({ params }) => {
          const rejected = requests.find(({ id }) => String(id) === params.id)
          requests = requests.filter((request) => request !== rejected)
          return HttpResponse.json({ appointment_request: rejected })
        }),
      )
      return { lists: () => lists }
    }

    async function openFirst() {
      renderPage()
      const card = (await screen.findByText(first.patient.name)).closest(
        'article',
      )
      fireEvent.click(
        within(card).getByRole('button', { name: 'Answer request' }),
      )
      return screen.getByRole('dialog', {
        name: 'Answer request from Rui Costa',
      })
    }

    it('opens the modal for the request on its card', async () => {
      const dialog = await openFirst()

      expect(within(dialog).getByText(first.patient.email)).toBeInTheDocument()
    })

    it('rejects, closes the modal, drops the card and confirms', async () => {
      serveRejectable()
      const dialog = await openFirst()

      fireEvent.click(within(dialog).getByRole('button', { name: 'Reject' }))

      const toast = await screen.findByText('Request rejected')
      expect(toast.closest('output')).toHaveRole('status')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      await waitFor(() =>
        expect(screen.queryByText(first.patient.name)).not.toBeInTheDocument(),
      )
      expect(screen.getByText(second.patient.name)).toBeInTheDocument()
    })

    it('goes back a page after answering the only card on the last page', async () => {
      // Four requests, 3 per page: the fourth is alone on page 2.
      let requests = [
        first,
        second,
        { ...first, id: 13 },
        { ...second, id: 14 },
      ]
      server.use(
        http.get(url, ({ request }) => {
          const page = Number(
            new URL(request.url).searchParams.get('page') ?? 1,
          )
          const pages = Math.ceil(requests.length / 3)
          return HttpResponse.json({
            ...nutritionistRequests,
            appointment_requests: requests.slice((page - 1) * 3, page * 3),
            meta: { page, pages, count: requests.length, series: [] },
          })
        }),
        http.patch(rejectUrl, ({ params }) => {
          const rejected = requests.find(({ id }) => String(id) === params.id)
          requests = requests.filter((request) => request !== rejected)
          return HttpResponse.json({ appointment_request: rejected })
        }),
      )
      renderPage('/nutritionists/1/requests?page=2')

      fireEvent.click(
        await screen.findByRole('button', { name: 'Answer request' }),
      )
      fireEvent.click(screen.getByRole('button', { name: 'Reject' }))

      await waitFor(() =>
        expect(screen.getByTestId('url-search')).toBeEmptyDOMElement(),
      )
      expect(
        await screen.findAllByRole('button', { name: 'Answer request' }),
      ).toHaveLength(3)
    })

    it('keeps the modal open with the reason and refreshes the list when it fails', async () => {
      const { lists } = serveRejectable()
      server.use(
        http.patch(rejectUrl, () =>
          HttpResponse.json(
            { error: 'This request was already answered.' },
            { status: 409 },
          ),
        ),
      )
      const dialog = await openFirst()
      const listsBefore = lists()

      fireEvent.click(within(dialog).getByRole('button', { name: 'Reject' }))

      expect(await within(dialog).findByRole('alert')).toHaveTextContent(
        'This request was already answered.',
      )
      await waitFor(() => expect(lists()).toBeGreaterThan(listsBefore))
      expect(screen.queryByText('Request rejected')).not.toBeInTheDocument()
    })
  })
})

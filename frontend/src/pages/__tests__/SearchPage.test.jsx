import { fireEvent, screen } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { API_URL } from '../../api/client.js'
import { renderWithQuery } from '../../test/render.jsx'
import { nutritionists, server } from '../../test/server.js'
import SearchPage from '../SearchPage'

const url = `${API_URL}/api/v1/nutritionists`

// Shows the router's current search string, so tests can read the URL.
function Search() {
  return <output data-testid="url-search">{useLocation().search}</output>
}

// Records the q each API request sent (null when absent).
function recordQueries() {
  const queries = []
  server.use(
    http.get(url, ({ request }) => {
      queries.push(new URL(request.url).searchParams.get('q'))
      return HttpResponse.json({ nutritionists })
    }),
  )
  return queries
}

function searchFor(term) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Name or service' }), {
    target: { value: term },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
}

describe('SearchPage', () => {
  it('shows the green search band above the results', () => {
    renderWithQuery(<SearchPage />)

    expect(screen.getByTestId('search-band')).toBeInTheDocument()
  })

  it('shows 3 skeleton cards while loading, then the nutritionists', async () => {
    renderWithQuery(<SearchPage />)

    const loading = screen.getByLabelText('Loading nutritionists')
    expect(loading).toHaveAttribute('aria-busy', 'true')
    expect(
      loading.querySelectorAll('[data-testid="skeleton-card"]'),
    ).toHaveLength(3)

    expect(
      await screen.findByRole('heading', { name: 'Ana Rodrigues' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Rui Almeida' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByLabelText('Loading nutritionists'),
    ).not.toBeInTheDocument()
  })

  it('shows the nutritionists as a list', async () => {
    renderWithQuery(<SearchPage />)

    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('shows an empty state when there are no nutritionists', async () => {
    server.use(http.get(url, () => HttpResponse.json({ nutritionists: [] })))

    renderWithQuery(<SearchPage />)

    expect(
      await screen.findByText('No nutritionists found'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Try another name or service.'),
    ).not.toBeInTheDocument()
  })

  it('suggests another term when a search finds no one', async () => {
    server.use(http.get(url, () => HttpResponse.json({ nutritionists: [] })))

    renderWithQuery(<SearchPage />, { route: '/?q=xyz' })

    expect(
      await screen.findByText('No nutritionists found'),
    ).toBeInTheDocument()
    expect(screen.getByText('Try another name or service.')).toBeInTheDocument()
  })

  it('searches the ?q= from the URL and shows it in the input', async () => {
    const queries = recordQueries()

    renderWithQuery(<SearchPage />, { route: '/?q=follow' })

    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    expect(queries).toEqual(['follow'])
    expect(
      screen.getByRole('searchbox', { name: 'Name or service' }),
    ).toHaveValue('follow')
  })

  it('puts a submitted term in ?q= and fetches it', async () => {
    const queries = recordQueries()
    renderWithQuery(
      <>
        <SearchPage />
        <Search />
      </>,
    )
    await screen.findByRole('heading', { name: 'Ana Rodrigues' })

    searchFor('joão')

    expect(screen.getByTestId('url-search')).toHaveTextContent(
      `?q=${encodeURIComponent('joão')}`,
    )
    await vi.waitFor(() => expect(queries).toEqual([null, 'joão']))
  })

  it('clears ?q= when a blank term is submitted', async () => {
    renderWithQuery(
      <>
        <SearchPage />
        <Search />
      </>,
      { route: '/?q=follow' },
    )
    await screen.findByRole('heading', { name: 'Ana Rodrigues' })

    searchFor('   ')

    expect(screen.getByTestId('url-search')).toBeEmptyDOMElement()
  })

  it('keeps the old results, dimmed, while a new search loads', async () => {
    renderWithQuery(<SearchPage />)
    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    server.use(
      http.get(url, async () => {
        await delay('infinite')
      }),
    )

    searchFor('follow')

    const results = await screen.findByRole('list')
    await vi.waitFor(() =>
      expect(results.closest('[aria-busy]')).toHaveAttribute(
        'aria-busy',
        'true',
      ),
    )
    expect(
      screen.getByRole('heading', { name: 'Ana Rodrigues' }),
    ).toBeInTheDocument()
    expect(screen.queryByTestId('skeleton-card')).not.toBeInTheDocument()
  })

  it('shows an error with Try again, which reloads the nutritionists', async () => {
    server.use(
      http.get(url, () => new HttpResponse(null, { status: 500 }), {
        once: true,
      }),
    )

    renderWithQuery(<SearchPage />)

    expect(
      await screen.findByText('Something went wrong loading nutritionists.'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('heading', { name: 'Ana Rodrigues' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Something went wrong loading nutritionists.'),
    ).not.toBeInTheDocument()
  })
})

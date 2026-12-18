import { act, fireEvent, screen, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { useLocation, useNavigate } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_URL } from '../api/client.js'
import i18n from '../i18n'
import { renderWithQuery } from '../test/render.jsx'
import { atlantis, nutritionists, onePage, server } from '../test/server.js'
import SearchPage from './SearchPage'

const url = `${API_URL}/api/v1/nutritionists`

// The browser's back button.
function Back() {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Back
    </button>
  )
}

// Shows the router's current search string, so tests can read the URL.
function Search() {
  return <output data-testid="url-search">{useLocation().search}</output>
}

// Records the ?<name>= each API request sent (null when absent).
function recordParam(name) {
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
function recordPages() {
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

const noOne = { nutritionists: [], meta: onePage(0) }

const notFound = 'We couldn’t find “Atlantis”. Showing results near Braga.'

function searchFor(term, location) {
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

describe('SearchPage', () => {
  afterEach(() => vi.unstubAllGlobals())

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
    server.use(http.get(url, () => HttpResponse.json(noOne)))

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
    server.use(http.get(url, () => HttpResponse.json(noOne)))

    renderWithQuery(<SearchPage />, { route: '/?q=xyz' })

    expect(
      await screen.findByText('No nutritionists found'),
    ).toBeInTheDocument()
    expect(screen.getByText('Try another name or service.')).toBeInTheDocument()
  })

  it('searches the ?q= from the URL and shows it in the input', async () => {
    const queries = recordParam('q')

    renderWithQuery(<SearchPage />, { route: '/?q=follow' })

    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    expect(queries).toEqual(['follow'])
    expect(
      screen.getByRole('searchbox', { name: 'Name or service' }),
    ).toHaveValue('follow')
  })

  it('puts a submitted term in ?q= and fetches it', async () => {
    const queries = recordParam('q')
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

  it('searches the ?location= from the URL and shows it in the input', async () => {
    const locations = recordParam('location')

    renderWithQuery(<SearchPage />, { route: '/?location=Lisboa' })

    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    // toContain: the previous test's last request can land here too.
    expect(locations).toContain('Lisboa')
    expect(screen.getByRole('searchbox', { name: 'Location' })).toHaveValue(
      'Lisboa',
    )
  })

  it('puts a submitted location in ?location=, next to ?q=', async () => {
    const locations = recordParam('location')
    renderWithQuery(
      <>
        <SearchPage />
        <Search />
      </>,
    )
    await screen.findByRole('heading', { name: 'Ana Rodrigues' })

    searchFor('follow', 'Porto')

    expect(screen.getByTestId('url-search')).toHaveTextContent(
      '?q=follow&location=Porto',
    )
    await vi.waitFor(() => expect(locations).toEqual([null, 'Porto']))
  })

  it('clears ?location= when a blank location is submitted', async () => {
    renderWithQuery(
      <>
        <SearchPage />
        <Search />
      </>,
      { route: '/?q=follow&location=Porto' },
    )
    await screen.findByRole('heading', { name: 'Ana Rodrigues' })

    searchFor('follow', '  ')

    expect(screen.getByTestId('url-search')).toHaveTextContent('?q=follow')
  })

  it('says so above the results when the location was not found', async () => {
    server.use(
      http.get(url, () =>
        HttpResponse.json({
          nutritionists,
          meta: { ...onePage(2), origin: atlantis },
        }),
      ),
    )

    renderWithQuery(<SearchPage />, { route: '/?location=Atlantis' })

    expect(await screen.findByText(notFound)).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('says so above the empty state too', async () => {
    server.use(
      http.get(url, () =>
        HttpResponse.json({
          nutritionists: [],
          meta: { ...onePage(0), origin: atlantis },
        }),
      ),
    )

    renderWithQuery(<SearchPage />, { route: '/?q=xyz&location=Atlantis' })

    await screen.findByText('No nutritionists found')
    expect(screen.getByText(notFound)).toBeInTheDocument()
  })

  it('shows no banner when the location was found or left blank', async () => {
    renderWithQuery(<SearchPage />)

    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    expect(screen.queryByText(/couldn’t find/)).not.toBeInTheDocument()
  })

  it('searches from ?lat=&lng= and shows Current location', async () => {
    const lats = recordParam('lat')

    renderWithQuery(<SearchPage />, { route: '/?lat=41.1579&lng=-8.6292' })

    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    expect(lats).toContain('41.1579')
    expect(screen.getByRole('searchbox', { name: 'Location' })).toHaveValue(
      'Current location',
    )
  })

  it('ignores invalid coordinates in the URL, like the API', async () => {
    const lats = recordParam('lat')

    renderWithQuery(<SearchPage />, { route: '/?lat=abc&lng=-8.6292' })

    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    expect(lats).not.toContain('abc')
    expect(screen.getByRole('searchbox', { name: 'Location' })).toHaveValue('')
  })

  it('puts the position from the crosshair in the URL', async () => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (onSuccess) =>
          onSuccess({ coords: { latitude: 41.1579, longitude: -8.6292 } }),
      },
    })
    renderWithQuery(
      <>
        <SearchPage />
        <Search />
      </>,
      { route: '/?q=ana&location=Lisboa&page=2' },
    )
    await screen.findByRole('heading', { name: 'Ana Rodrigues' })

    fireEvent.click(screen.getByRole('button', { name: 'Use my location' }))

    expect(screen.getByTestId('url-search')).toHaveTextContent(
      '?q=ana&lat=41.1579&lng=-8.6292',
    )
  })

  it('resets the location input to the URL on the back button', async () => {
    renderWithQuery(
      <>
        <SearchPage />
        <Back />
      </>,
      { route: '/?q=ana&location=Lisboa' },
    )
    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    // Only the location changes, so the reset can't come from ?q= alone.
    searchFor('ana', 'Porto')

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByRole('searchbox', { name: 'Location' })).toHaveValue(
      'Lisboa',
    )
  })

  it('shows the page links under the results', async () => {
    recordPages()

    renderWithQuery(<SearchPage />)

    const nav = await screen.findByRole('navigation', { name: 'Pagination' })
    expect(nav).toHaveTextContent('123')
  })

  it('shows no page links when no one matches', async () => {
    server.use(http.get(url, () => HttpResponse.json(noOne)))

    renderWithQuery(<SearchPage />, { route: '/?q=xyz' })

    await screen.findByText('No nutritionists found')
    expect(
      screen.queryByRole('navigation', { name: 'Pagination' }),
    ).not.toBeInTheDocument()
  })

  it('fetches the ?page= from the URL', async () => {
    const pages = recordPages()

    renderWithQuery(<SearchPage />, { route: '/?q=follow&page=2' })

    const nav = await screen.findByRole('navigation', { name: 'Pagination' })
    expect(pages).toEqual(['2'])
    expect(within(nav).getByText('2')).toHaveAttribute('aria-current', 'page')
  })

  it('fetches page 1 for a ?page= that is not a plain page number', async () => {
    const pages = recordPages()

    renderWithQuery(<SearchPage />, { route: '/?q=follow&page=2abc' })

    const nav = await screen.findByRole('navigation', { name: 'Pagination' })
    expect(pages).toEqual([null])
    expect(within(nav).getByText('1')).toHaveAttribute('aria-current', 'page')
  })

  it('puts the clicked page in ?page=, keeping ?q=', async () => {
    const pages = recordPages()
    renderWithQuery(
      <>
        <SearchPage />
        <Search />
      </>,
      { route: '/?q=follow' },
    )
    const nav = await screen.findByRole('navigation', { name: 'Pagination' })

    fireEvent.click(within(nav).getByRole('link', { name: '2' }))

    expect(screen.getByTestId('url-search')).toHaveTextContent(
      '?q=follow&page=2',
    )
    await vi.waitFor(() => expect(pages).toEqual([null, '2']))
  })

  it('drops ?page= when going back to page 1', async () => {
    const pages = recordPages()
    renderWithQuery(
      <>
        <SearchPage />
        <Search />
      </>,
      { route: '/?q=follow&page=2' },
    )
    const nav = await screen.findByRole('navigation', { name: 'Pagination' })

    fireEvent.click(within(nav).getByRole('link', { name: '1' }))

    expect(screen.getByTestId('url-search')).toHaveTextContent('?q=follow')
    await vi.waitFor(() => expect(pages).toEqual(['2', null]))
  })

  it('keeps ?location= in the page links', async () => {
    recordPages()
    renderWithQuery(<SearchPage />, { route: '/?location=Porto' })
    const nav = await screen.findByRole('navigation', { name: 'Pagination' })

    expect(within(nav).getByRole('link', { name: '2' })).toHaveAttribute(
      'href',
      '/?location=Porto&page=2',
    )
  })

  it('drops ?page= on a new search', async () => {
    const pages = recordPages()
    renderWithQuery(
      <>
        <SearchPage />
        <Search />
      </>,
      { route: '/?q=follow&page=2' },
    )
    await screen.findByRole('navigation', { name: 'Pagination' })

    searchFor('ana')

    expect(screen.getByTestId('url-search')).toHaveTextContent('?q=ana')
    await vi.waitFor(() => expect(pages).toEqual(['2', null]))
  })

  it('goes to page 1 when ?page= is past the last page', async () => {
    const pages = recordPages()
    renderWithQuery(
      <>
        <SearchPage />
        <Search />
      </>,
      { route: '/?q=follow&page=9' },
    )

    await vi.waitFor(() =>
      expect(screen.getByTestId('url-search')).toHaveTextContent('?q=follow'),
    )
    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    expect(pages).toEqual(['9', null])
    expect(screen.queryByText('No nutritionists found')).not.toBeInTheDocument()
  })

  it('opens each card on its new first service after a new search', async () => {
    const [first, followUp] = [
      { ...nutritionists[0].services[0], id: 1, name: 'First appointment' },
      { ...nutritionists[0].services[0], id: 2, name: 'Follow-up' },
    ]
    server.use(
      http.get(url, ({ request }) => {
        const q = new URL(request.url).searchParams.get('q')
        // The API puts the matching service first.
        const services = q === 'follow' ? [followUp, first] : [first, followUp]
        return HttpResponse.json({
          nutritionists: [{ ...nutritionists[0], services }],
          meta: onePage(1),
        })
      }),
    )
    renderWithQuery(<SearchPage />)
    expect(
      await screen.findByRole('combobox', { name: 'Service' }),
    ).toHaveDisplayValue('First appointment')

    searchFor('follow')

    await vi.waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: 'Service' }),
      ).toHaveDisplayValue('Follow-up'),
    )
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

describe('SearchPage in Portuguese', () => {
  afterEach(() => act(() => i18n.changeLanguage('en')))

  it('shows the page in Portuguese', async () => {
    await act(() => i18n.changeLanguage('pt'))
    renderWithQuery(<SearchPage />)

    await screen.findByRole('heading', { name: 'Ana Rodrigues' })
    const card = screen.getAllByRole('article')[0]
    expect(
      within(card).getByRole('button', { name: 'Pedir consulta' }),
    ).toBeInTheDocument()
    expect(within(card).getByText('45,00 €')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Pesquisar' }),
    ).toBeInTheDocument()
  })
})

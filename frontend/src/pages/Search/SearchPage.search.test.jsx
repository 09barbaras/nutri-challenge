import { fireEvent, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithQuery } from '../../test/render.jsx'
import {
  url,
  notFound,
  Back,
  Search,
  recordParam,
  searchFor,
} from '../../test/searchPage.jsx'
import { atlantis, nutritionists, onePage, server } from '../../test/server.js'
import SearchPage from './SearchPage'

describe('SearchPage: searching by term and location', () => {
  afterEach(() => vi.unstubAllGlobals())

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
})

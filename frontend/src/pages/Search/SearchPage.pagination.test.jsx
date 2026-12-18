import { fireEvent, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithQuery } from '../../test/render.jsx'
import {
  url,
  noOne,
  Search,
  recordPages,
  searchFor,
} from '../../test/searchPage.jsx'
import { server } from '../../test/server.js'
import SearchPage from './SearchPage'

describe('SearchPage: pagination', () => {
  afterEach(() => vi.unstubAllGlobals())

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
})

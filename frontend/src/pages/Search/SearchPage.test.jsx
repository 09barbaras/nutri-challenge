import { act, fireEvent, screen, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../i18n'
import { renderWithQuery } from '../../test/render.jsx'
import { url, noOne, searchFor } from '../../test/searchPage.jsx'
import { nutritionists, onePage, server } from '../../test/server.js'
import SearchPage from './SearchPage'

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

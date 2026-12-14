import { fireEvent, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API_URL } from '../../api/client.js'
import { renderWithQuery } from '../../test/render.jsx'
import { server } from '../../test/server.js'
import SearchPage from '../SearchPage'

const url = `${API_URL}/api/v1/nutritionists`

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

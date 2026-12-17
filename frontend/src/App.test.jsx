import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { renderWithQuery } from './test/render.jsx'

describe('App', () => {
  it('renders the header', () => {
    renderWithQuery(<App />)

    expect(screen.getByRole('banner')).toBeInTheDocument()
  })

  it.each(['/', '/nutritionists', '/nutritionists/1/requests', '/nope'])(
    'shows the footer with the language dropdown at %s',
    (route) => {
      renderWithQuery(<App />, { route })

      expect(screen.getByRole('contentinfo')).toContainElement(
        screen.getByRole('combobox', { name: 'Language' }),
      )
    },
  )

  it('shows the nutritionists in the main column', async () => {
    renderWithQuery(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Ana Rodrigues' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('list'))
  })

  it('shows the nutritionist picker at /nutritionists', async () => {
    renderWithQuery(<App />, { route: '/nutritionists' })

    expect(
      screen.getByRole('heading', { name: 'Choose a nutritionist' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('link', { name: /Ana Rodrigues/ }),
    ).toHaveAttribute('href', '/nutritionists/1/requests')
  })

  it("shows a nutritionist's requests at /nutritionists/:id/requests", async () => {
    renderWithQuery(<App />, { route: '/nutritionists/1/requests' })

    expect(
      screen.getByRole('heading', { name: 'Pending Requests' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Rui Costa')).toBeInTheDocument()
  })

  it('shows Page not found for an unknown path', () => {
    renderWithQuery(<App />, { route: '/nope' })

    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(screen.queryByTestId('search-band')).not.toBeInTheDocument()
  })

  it('goes back to the search from Page not found', async () => {
    renderWithQuery(<App />, { route: '/nope' })

    fireEvent.click(screen.getByRole('link', { name: 'Back to search' }))

    expect(
      await screen.findByRole('heading', { name: 'Ana Rodrigues' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Page not found')).not.toBeInTheDocument()
  })
})

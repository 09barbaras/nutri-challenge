import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import Header from '../Header'

const PROFESSIONAL_LINK =
  /are you a nutrition professional\? get to know our software/i

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Header />
    </MemoryRouter>,
  )
}

describe('Header', () => {
  it('is the page banner', () => {
    renderAt('/')

    expect(screen.getByRole('banner')).toBeInTheDocument()
  })

  it('shows the Nutri wordmark', () => {
    renderAt('/')

    expect(screen.getByText('Nutri')).toBeInTheDocument()
  })

  it('shows the heart logo, hidden from screen readers', () => {
    const { container } = renderAt('/')

    const icon = container.querySelector('svg.lucide-heart')
    expect(icon).toBeInTheDocument()
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })

  it('leaves the search band to the search page', () => {
    renderAt('/')

    expect(screen.queryByTestId('search-band')).not.toBeInTheDocument()
  })

  it.each(['/', '/nutritionists', '/nutritionists/1/requests'])(
    'links the logo home at %s',
    (path) => {
      renderAt(path)

      expect(screen.getByRole('link', { name: 'Nutri, home' })).toHaveAttribute(
        'href',
        '/',
      )
    },
  )

  it.each(['/', '/unknown'])(
    'links patients to the nutritionist picker at %s',
    (path) => {
      renderAt(path)

      expect(
        screen.getByRole('link', { name: PROFESSIONAL_LINK }),
      ).toHaveAttribute('href', '/nutritionists')
    },
  )

  it.each(['/nutritionists', '/nutritionists/1/requests'])(
    'hides the professional link on nutritionist pages at %s',
    (path) => {
      renderAt(path)

      expect(
        screen.queryByRole('link', { name: PROFESSIONAL_LINK }),
      ).not.toBeInTheDocument()
    },
  )
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Header from '../Header'

describe('Header', () => {
  it('is the page banner', () => {
    render(<Header />)

    expect(screen.getByRole('banner')).toBeInTheDocument()
  })

  it('shows the Nutri wordmark', () => {
    render(<Header />)

    expect(screen.getByText('Nutri')).toBeInTheDocument()
  })

  it('shows the heart logo, hidden from screen readers', () => {
    const { container } = render(<Header />)

    const icon = container.querySelector('svg.lucide-heart')
    expect(icon).toBeInTheDocument()
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })

  it('leaves the search band to the search page', () => {
    render(<Header />)

    expect(screen.queryByTestId('search-band')).not.toBeInTheDocument()
  })

  it('has no links yet', () => {
    render(<Header />)

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})

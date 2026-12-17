import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import OriginBanner from '../OriginBanner'

describe('OriginBanner', () => {
  it('says the typed location was not found and Braga is used', () => {
    render(
      <OriginBanner
        origin={{ query: 'Atlantis', name: 'Braga', fallback: true }}
      />,
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'We couldn’t find “Atlantis”. Showing results near Braga.',
    )
  })

  it('shows nothing when the location was found or left blank', () => {
    const { container } = render(
      <OriginBanner
        origin={{ query: 'Porto', name: 'Porto', fallback: false }}
      />,
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('shows nothing without an origin', () => {
    const { container } = render(<OriginBanner />)

    expect(container).toBeEmptyDOMElement()
  })
})

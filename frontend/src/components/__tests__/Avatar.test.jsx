import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Avatar from '../Avatar'

describe('Avatar', () => {
  it('shows the photo when there is one, hidden from screen readers', () => {
    const { container } = render(
      <Avatar name="Ana Rodrigues" url="/avatars/avatar-02.svg" />,
    )

    const img = container.querySelector('img')
    expect(img).toHaveAttribute('src', '/avatars/avatar-02.svg')
    expect(img).toHaveAttribute('alt', '')
  })

  it('shows the first and last initials on a light tint by default', () => {
    const { container } = render(<Avatar name="Rui Pedro Costa" />)

    const circle = container.firstChild
    expect(circle).toHaveTextContent('RC')
    expect(circle).toHaveAttribute('aria-hidden', 'true')
    expect(circle).toHaveClass('bg-brand-tint', 'text-brand-text')
  })

  it('shows white initials on solid green with tone="solid"', () => {
    const { container } = render(<Avatar name="Rui Costa" tone="solid" />)

    expect(container.firstChild).toHaveClass('bg-brand-text', 'text-white')
    expect(container.firstChild).not.toHaveClass('bg-brand-tint')
  })
})

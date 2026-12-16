import { fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import Button from '../Button'

describe('Button', () => {
  it('is a plain button by default, so it never submits a form by accident', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Try again</Button>)

    const button = screen.getByRole('button', { name: 'Try again' })
    expect(button).toHaveAttribute('type', 'button')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('can submit a form and be disabled', () => {
    render(
      <Button type="submit" disabled>
        Search
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Search' })
    expect(button).toHaveAttribute('type', 'submit')
    expect(button).toBeDisabled()
  })

  it('styles each variant differently and keeps extra classes', () => {
    render(
      <>
        <Button className="w-full">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="tint">Tint</Button>
      </>,
    )

    const primary = screen.getByRole('button', { name: 'Primary' })
    expect(primary).toHaveClass('bg-accent-500', 'w-full')
    expect(screen.getByRole('button', { name: 'Secondary' })).toHaveClass(
      'bg-brand-text',
    )
    expect(screen.getByRole('button', { name: 'Tint' })).toHaveClass(
      'bg-brand-tint',
    )
  })

  it('renders a link that looks like a button, without a type', () => {
    render(
      <MemoryRouter>
        <Button as={Link} to="/" size="sm">
          Back to search
        </Button>
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: 'Back to search' })
    expect(link).toHaveAttribute('href', '/')
    expect(link).not.toHaveAttribute('type')
    expect(link).toHaveClass('bg-accent-500', 'h-8')
  })
})

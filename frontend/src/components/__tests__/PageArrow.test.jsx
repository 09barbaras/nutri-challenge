import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import PageArrow from '../PageArrow'

function renderArrow(props) {
  render(
    <MemoryRouter>
      <PageArrow label="Next page" className="box" {...props}>
        ›
      </PageArrow>
    </MemoryRouter>,
  )
}

describe('PageArrow', () => {
  it('links to the target with its label', () => {
    renderArrow({ to: '?page=2' })

    const link = screen.getByRole('link', { name: 'Next page' })
    expect(link).toHaveAttribute('href', '/?page=2')
    expect(link).toHaveClass('box')
  })

  it('calls onClick when followed', () => {
    const onClick = vi.fn()
    renderArrow({ to: '?page=2', onClick })

    fireEvent.click(screen.getByRole('link', { name: 'Next page' }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('is a disabled span, not a link, without a target', () => {
    renderArrow({ to: null })

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    const arrow = screen.getByLabelText('Next page')
    expect(arrow).toHaveAttribute('aria-disabled', 'true')
    expect(arrow).toHaveClass('box', 'text-placeholder')
  })
})

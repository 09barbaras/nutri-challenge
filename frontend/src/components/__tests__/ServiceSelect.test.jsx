import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ServiceSelect from '../ServiceSelect'

const services = [
  { id: 1, name: 'First appointment' },
  { id: 2, name: 'Follow-up' },
  { id: 3, name: 'Weight management' },
]

describe('ServiceSelect', () => {
  it('lists every service with the selected one shown', () => {
    render(<ServiceSelect services={services} value={2} onChange={() => {}} />)

    const select = screen.getByRole('combobox', { name: 'Service' })
    expect(select).toHaveDisplayValue('Follow-up')
    expect(
      screen.getAllByRole('option').map((option) => option.textContent),
    ).toEqual(['First appointment', 'Follow-up', 'Weight management'])
  })

  // A native <select> is as wide as its longest option, so the chevron
  // sat further from short names. The name shown is a span the width of
  // the selected name; the select covers it, invisible, for input.
  it('shows the selected name in a span the chevron follows', () => {
    const { rerender } = render(
      <ServiceSelect services={services} value={2} onChange={() => {}} />,
    )

    const shown = screen.getByText('Follow-up', { selector: 'span' })
    expect(shown).toHaveAttribute('aria-hidden', 'true')
    expect(shown.nextElementSibling).toBe(
      screen.getByRole('combobox', { name: 'Service' }),
    )

    rerender(
      <ServiceSelect services={services} value={3} onChange={() => {}} />,
    )
    expect(
      screen.getByText('Weight management', { selector: 'span' }),
    ).toBeInTheDocument()
  })

  it('calls onChange with the chosen service id', () => {
    const onChange = vi.fn()
    render(<ServiceSelect services={services} value={1} onChange={onChange} />)

    fireEvent.change(screen.getByRole('combobox', { name: 'Service' }), {
      target: { value: '3' },
    })

    expect(onChange).toHaveBeenCalledWith(3)
  })

  it('shows a single service as plain text, without a dropdown', () => {
    const { container } = render(
      <ServiceSelect services={[services[0]]} value={1} onChange={() => {}} />,
    )

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.getByText('First appointment')).toBeInTheDocument()
    expect(container.querySelector('svg')).not.toBeInTheDocument()
  })
})

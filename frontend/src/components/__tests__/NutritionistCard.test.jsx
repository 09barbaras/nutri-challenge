import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import NutritionistCard from '../NutritionistCard'

const withAvatar = {
  id: 1,
  name: 'Ana Rodrigues',
  title: 'Dietitian',
  license_number: '2963N',
  avatar_url: 'http://localhost:3000/avatars/avatar-02.svg',
  services: [
    {
      id: 1,
      name: 'First appointment',
      price_cents: 4500,
      currency: 'EUR',
      duration_minutes: 60,
      location: {
        name: 'Clínica Nutri Braga',
        address: 'Avenida da Liberdade 120',
        city: 'Braga',
      },
    },
    {
      id: 2,
      name: 'Follow-up',
      price_cents: 3000,
      currency: 'EUR',
      duration_minutes: 30,
      location: { name: null, address: 'Rua do Raio 1', city: 'Porto' },
    },
  ],
}

const withoutAvatar = { ...withAvatar, avatar_url: null }

// Looks up a <dd> by its (visually hidden) <dt> label.
function detail(label) {
  const term = screen.getByText(label, { selector: 'dt' })
  return term.parentElement.querySelector('dd')
}

describe('NutritionistCard', () => {
  it("shows the first service's name, price and location", () => {
    render(<NutritionistCard nutritionist={withAvatar} />)

    expect(detail('Service')).toHaveTextContent('First appointment')
    expect(detail('Price')).toHaveTextContent('€45.00')
    expect(detail('Location')).toHaveTextContent(
      'Clínica Nutri BragaAvenida da Liberdade 120Braga',
    )
    expect(
      screen.getByRole('combobox', { name: 'Service' }),
    ).toHaveDisplayValue('First appointment')
  })

  it('switches the price and location when another service is chosen', () => {
    render(<NutritionistCard nutritionist={withAvatar} />)

    fireEvent.change(screen.getByRole('combobox', { name: 'Service' }), {
      target: { value: '2' },
    })

    expect(detail('Price')).toHaveTextContent('€30.00')
    expect(detail('Location')).toHaveTextContent('Rua do Raio 1Porto')
  })

  it('shows the address first when the location has no name', () => {
    const [, followUp] = withAvatar.services
    render(
      <NutritionistCard
        nutritionist={{ ...withAvatar, services: [followUp] }}
      />,
    )

    const lines = [...detail('Location').children].map((el) => el.textContent)
    expect(lines).toEqual(['Rua do Raio 1', 'Porto'])
  })

  it('shows no service details when there are no services', () => {
    render(<NutritionistCard nutritionist={{ ...withAvatar, services: [] }} />)

    expect(
      screen.getByRole('heading', { name: 'Ana Rodrigues' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Service')).not.toBeInTheDocument()
    expect(screen.queryByText('Price')).not.toBeInTheDocument()
    expect(screen.queryByText('Location')).not.toBeInTheDocument()
  })

  it('shows the name as a heading and the title with the licence number', () => {
    render(<NutritionistCard nutritionist={withAvatar} />)

    expect(
      screen.getByRole('heading', { name: 'Ana Rodrigues' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Dietitian • 2963N')).toBeInTheDocument()
  })

  it('shows the avatar image when there is one', () => {
    const { container } = render(<NutritionistCard nutritionist={withAvatar} />)

    const img = container.querySelector('img')
    expect(img).toHaveAttribute('src', withAvatar.avatar_url)
    expect(img).toHaveAttribute('alt', '')
  })

  it('shows the initials instead when there is no avatar', () => {
    const { container } = render(
      <NutritionistCard nutritionist={withoutAvatar} />,
    )

    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(screen.getByText('AR')).toHaveAttribute('aria-hidden', 'true')
  })

  it('shows Schedule appointment and Personal page as coming soon', () => {
    render(<NutritionistCard nutritionist={withAvatar} />)

    for (const name of ['Schedule appointment', 'Personal page']) {
      const button = screen.getByRole('button', { name })
      expect(button).toHaveAttribute('aria-disabled', 'true')
      expect(button).toHaveAccessibleDescription('Coming soon')
      expect(button).not.toHaveAttribute('title')
    }
  })

  it('links each button to its own Coming soon tooltip', () => {
    render(<NutritionistCard nutritionist={withAvatar} />)

    const tooltips = screen.getAllByRole('tooltip', { hidden: true })
    expect(tooltips).toHaveLength(2)
    expect(tooltips[0].id).not.toBe(tooltips[1].id)
    for (const tooltip of tooltips) {
      expect(tooltip).toHaveTextContent('Coming soon')
    }
  })

  it('does nothing when Schedule appointment is clicked', () => {
    const { container } = render(<NutritionistCard nutritionist={withAvatar} />)
    const before = container.innerHTML

    fireEvent.click(
      screen.getByRole('button', { name: 'Schedule appointment' }),
    )

    expect(container.innerHTML).toBe(before)
  })
})

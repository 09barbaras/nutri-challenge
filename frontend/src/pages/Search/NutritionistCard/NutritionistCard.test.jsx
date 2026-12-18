import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithQuery } from '../../../test/render.jsx'
import NutritionistCard from './NutritionistCard'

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

// Searched from a location: each service has its distance.
const withDistances = {
  ...withAvatar,
  services: [
    { ...withAvatar.services[0], distance_km: 3.7 },
    { ...withAvatar.services[1], distance_km: 273.9 },
  ],
}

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

  it("shows the service's distance after its city", () => {
    render(<NutritionistCard nutritionist={withDistances} />)

    expect(detail('Location')).toHaveTextContent(/Braga · 3\.7 km$/)
  })

  it('switches the distance with the service', () => {
    render(<NutritionistCard nutritionist={withDistances} />)

    fireEvent.change(screen.getByRole('combobox', { name: 'Service' }), {
      target: { value: '2' },
    })

    expect(detail('Location')).toHaveTextContent(/Porto · 274 km$/)
  })

  it('shows the city alone without a distance', () => {
    const fromBraga = {
      ...withAvatar,
      services: [{ ...withAvatar.services[0], distance_km: null }],
    }
    render(<NutritionistCard nutritionist={fromBraga} />)

    expect(detail('Location')).toHaveTextContent(/Braga$/)
    expect(detail('Location')).not.toHaveTextContent('·')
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

  // On mobile everything stacks in DOM order, so the buttons come last.
  it('reads who, where, what, then the buttons', () => {
    render(<NutritionistCard nutritionist={withAvatar} />)

    const inOrder = [
      screen.getByRole('heading', { name: 'Ana Rodrigues' }),
      screen.getByText('Clínica Nutri Braga'),
      screen.getByRole('combobox', { name: 'Service' }),
      screen.getByText('€45.00'),
      screen.getByRole('button', { name: 'Schedule appointment' }),
    ]
    inOrder.slice(1).forEach((element, index) => {
      expect(
        inOrder[index].compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })
  })

  it('shows Personal page as coming soon', () => {
    render(<NutritionistCard nutritionist={withAvatar} />)

    const button = screen.getByRole('button', { name: 'Personal page' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAccessibleDescription('Coming soon')
    expect(button).not.toHaveAttribute('title')
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent(
      'Coming soon',
    )
  })

  it('enables Schedule appointment', () => {
    render(<NutritionistCard nutritionist={withAvatar} />)

    const button = screen.getByRole('button', { name: 'Schedule appointment' })
    expect(button).toBeEnabled()
    expect(button).not.toHaveAttribute('aria-disabled')
  })

  it('opens the request modal with the selected service', () => {
    renderWithQuery(<NutritionistCard nutritionist={withAvatar} />)

    fireEvent.change(screen.getByRole('combobox', { name: 'Service' }), {
      target: { value: '2' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Schedule appointment' }),
    )

    const dialog = screen.getByRole('dialog', {
      name: 'Request an appointment with Ana Rodrigues',
    })
    expect(dialog).toHaveTextContent('Follow-up · €30.00')
  })

  it('closes the modal and returns focus to Schedule appointment', () => {
    renderWithQuery(<NutritionistCard nutritionist={withAvatar} />)
    const schedule = screen.getByRole('button', {
      name: 'Schedule appointment',
    })

    // A browser focuses the button on click; jsdom doesn't.
    schedule.focus()
    fireEvent.click(schedule)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(schedule).toHaveFocus()
  })

  it('disables Schedule appointment when there are no services', () => {
    render(<NutritionistCard nutritionist={{ ...withAvatar, services: [] }} />)

    expect(
      screen.getByRole('button', { name: 'Schedule appointment' }),
    ).toBeDisabled()
  })
})

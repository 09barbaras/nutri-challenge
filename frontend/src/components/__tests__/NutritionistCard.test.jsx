import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import NutritionistCard from '../NutritionistCard'

const withAvatar = {
  id: 1,
  name: 'Ana Rodrigues',
  title: 'Dietitian',
  license_number: '2963N',
  avatar_url: 'http://localhost:3000/avatars/avatar-02.svg',
}

const withoutAvatar = { ...withAvatar, avatar_url: null }

describe('NutritionistCard', () => {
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

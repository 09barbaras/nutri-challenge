import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { renderWithQuery } from './test/render.jsx'

describe('App', () => {
  it('renders the header', () => {
    renderWithQuery(<App />)

    expect(screen.getByRole('banner')).toBeInTheDocument()
  })

  it('shows the nutritionists in the main column', async () => {
    renderWithQuery(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Ana Rodrigues' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('list'))
  })
})

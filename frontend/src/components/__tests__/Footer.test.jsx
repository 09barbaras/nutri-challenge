import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '../../i18n'
import Footer from '../Footer'

describe('Footer', () => {
  afterEach(() => act(() => i18n.changeLanguage('en')))

  it('is the page footer', () => {
    render(<Footer />)

    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('offers each language by its own name, English selected', () => {
    render(<Footer />)

    const select = screen.getByRole('combobox', { name: 'Language' })
    expect(select).toHaveDisplayValue('English')
    expect(
      screen.getAllByRole('option').map((option) => option.textContent),
    ).toEqual(['English', 'Português'])
  })

  it('switches the app to Portuguese', () => {
    render(<Footer />)

    fireEvent.change(screen.getByRole('combobox', { name: 'Language' }), {
      target: { value: 'pt' },
    })

    expect(i18n.resolvedLanguage).toBe('pt')
    expect(document.documentElement.lang).toBe('pt')
    expect(screen.getByRole('combobox', { name: 'Idioma' })).toHaveDisplayValue(
      'Português',
    )
  })
})

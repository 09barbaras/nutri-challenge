import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import SearchBar from '../SearchBar'

function input() {
  return screen.getByRole('searchbox', { name: 'Name or service' })
}

function locationInput() {
  return screen.getByRole('searchbox', { name: 'Location' })
}

describe('SearchBar', () => {
  it('shows the name input with its placeholder and a Search button', () => {
    render(<SearchBar onSearch={() => {}} />)

    expect(input()).toHaveAttribute('placeholder', 'Name, service…')
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument()
  })

  it('starts with the current term', () => {
    render(<SearchBar term="follow" onSearch={() => {}} />)

    expect(input()).toHaveValue('follow')
  })

  it('searches the trimmed term on a Search click', () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} />)

    fireEvent.change(input(), { target: { value: '  joão ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(onSearch).toHaveBeenCalledWith({ q: 'joão', location: '' })
  })

  it('searches on Enter', () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} />)

    fireEvent.change(input(), { target: { value: 'follow' } })
    fireEvent.submit(input())

    expect(onSearch).toHaveBeenCalledWith({ q: 'follow', location: '' })
  })

  it('does not search while typing', () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} />)

    fireEvent.change(input(), { target: { value: 'follow' } })
    fireEvent.change(locationInput(), { target: { value: 'Lisboa' } })

    expect(onSearch).not.toHaveBeenCalled()
  })

  it('shows the location input with its placeholder', () => {
    render(<SearchBar onSearch={() => {}} />)

    expect(locationInput()).toHaveAttribute('placeholder', 'Location')
  })

  it('starts with the current location', () => {
    render(<SearchBar location="Porto" onSearch={() => {}} />)

    expect(locationInput()).toHaveValue('Porto')
  })

  it('searches the term and the location together, both trimmed', () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} />)

    fireEvent.change(input(), { target: { value: ' follow ' } })
    fireEvent.change(locationInput(), { target: { value: '  Lisboa ' } })
    fireEvent.submit(locationInput())

    expect(onSearch).toHaveBeenCalledWith({ q: 'follow', location: 'Lisboa' })
  })
})

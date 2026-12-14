import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import SearchBar from '../SearchBar'

function input() {
  return screen.getByRole('searchbox', { name: 'Name or service' })
}

describe('SearchBar', () => {
  it('shows the name input with the mockup placeholder and a Search button', () => {
    render(<SearchBar onSearch={() => {}} />)

    expect(input()).toHaveAttribute(
      'placeholder',
      'Name, service, online appointment…',
    )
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

    expect(onSearch).toHaveBeenCalledWith('joão')
  })

  it('searches on Enter', () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} />)

    fireEvent.change(input(), { target: { value: 'follow' } })
    fireEvent.submit(input())

    expect(onSearch).toHaveBeenCalledWith('follow')
  })

  it('does not search while typing', () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} />)

    fireEvent.change(input(), { target: { value: 'follow' } })

    expect(onSearch).not.toHaveBeenCalled()
  })
})

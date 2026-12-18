import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import SearchBar from './SearchBar'

function locationInput() {
  return screen.getByRole('searchbox', { name: 'Location' })
}

const LABEL = 'Current location'

function renderFromPosition() {
  const onSearch = vi.fn()
  render(
    <SearchBar position={{ lat: 41.1579, lng: -8.6292 }} onSearch={onSearch} />,
  )
  return onSearch
}

// After the crosshair, the location box shows "Current location". Typing
// there must give the place typed, not "Current locationPorto".
describe('SearchBar, when the patient edits Current location', () => {
  it('keeps only what is typed after it, and searches for that', async () => {
    const user = userEvent.setup()
    const onSearch = renderFromPosition()

    await user.type(locationInput(), 'Porto{Enter}')

    expect(locationInput()).toHaveValue('Porto')
    expect(onSearch).toHaveBeenCalledWith({ q: '', location: 'Porto' })
  })

  it('keeps only what is typed before it', async () => {
    const user = userEvent.setup()
    renderFromPosition()

    await user.type(locationInput(), 'B', {
      initialSelectionStart: 0,
      initialSelectionEnd: 0,
    })

    expect(locationInput()).toHaveValue('B')
  })

  it('clears it on Backspace', async () => {
    const user = userEvent.setup()
    const onSearch = renderFromPosition()

    await user.type(locationInput(), '{Backspace}{Enter}')

    expect(locationInput()).toHaveValue('')
    expect(onSearch).toHaveBeenCalledWith({ q: '', location: '' })
  })

  it('keeps what is typed over it once selected', async () => {
    const user = userEvent.setup()
    renderFromPosition()

    await user.type(locationInput(), 'Coimbra', {
      initialSelectionStart: 0,
      initialSelectionEnd: LABEL.length,
    })

    expect(locationInput()).toHaveValue('Coimbra')
  })
})

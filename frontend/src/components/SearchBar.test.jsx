import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SearchBar from './SearchBar'

function input() {
  return screen.getByRole('searchbox', { name: 'Name or service' })
}

function locationInput() {
  return screen.getByRole('searchbox', { name: 'Location' })
}

function crosshair() {
  return screen.getByRole('button', { name: 'Use my location' })
}

// Stubs the browser's geolocation: answers with a position, or fails
// with a GeolocationPositionError code (1 blocked, 2 unavailable,
// 3 timeout). Returns the getCurrentPosition mock.
function stubGeolocation(result) {
  const getCurrentPosition = vi.fn((onSuccess, onError) =>
    result.code
      ? onError({ code: result.code })
      : onSuccess({ coords: result }),
  )
  vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
  return getCurrentPosition
}

const blocked =
  'Location access is blocked. Allow it in your browser settings to use your location.'
const unavailable = 'We couldn’t get your location. Try again or type a city.'

describe('SearchBar', () => {
  afterEach(() => vi.unstubAllGlobals())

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

  describe('the crosshair', () => {
    it('searches from the position, rounded, with the term', () => {
      const getCurrentPosition = stubGeolocation({
        latitude: 41.157912345,
        longitude: -8.629198765,
      })
      const onSearch = vi.fn()
      render(<SearchBar term="follow" onSearch={onSearch} />)

      fireEvent.click(crosshair())

      expect(getCurrentPosition).toHaveBeenCalledWith(
        expect.any(Function),
        expect.any(Function),
        { timeout: 8000 },
      )
      expect(onSearch).toHaveBeenCalledWith({
        q: 'follow',
        position: { lat: 41.1579, lng: -8.6292 },
      })
    })

    it('does not ask for the position until clicked', () => {
      const getCurrentPosition = stubGeolocation({ latitude: 1, longitude: 2 })

      render(<SearchBar onSearch={() => {}} />)

      expect(getCurrentPosition).not.toHaveBeenCalled()
    })

    it('shows Current location when searching from a position', () => {
      render(
        <SearchBar
          position={{ lat: 41.1579, lng: -8.6292 }}
          onSearch={() => {}}
        />,
      )

      expect(locationInput()).toHaveValue('Current location')
    })

    it('keeps the position when searching again without typing', () => {
      const onSearch = vi.fn()
      render(
        <SearchBar
          term="ana"
          position={{ lat: 41.1579, lng: -8.6292 }}
          onSearch={onSearch}
        />,
      )

      fireEvent.submit(locationInput())

      expect(onSearch).toHaveBeenCalledWith({
        q: 'ana',
        position: { lat: 41.1579, lng: -8.6292 },
      })
    })

    it('drops the position once the patient types a location', () => {
      const onSearch = vi.fn()
      render(
        <SearchBar
          position={{ lat: 41.1579, lng: -8.6292 }}
          onSearch={onSearch}
        />,
      )

      fireEvent.change(locationInput(), { target: { value: 'Porto' } })
      fireEvent.submit(locationInput())

      expect(onSearch).toHaveBeenCalledWith({ q: '', location: 'Porto' })
    })

    it('shows Current location again when the crosshair finds the same position', () => {
      stubGeolocation({ latitude: 41.1579, longitude: -8.6292 })
      render(
        <SearchBar
          position={{ lat: 41.1579, lng: -8.6292 }}
          onSearch={() => {}}
        />,
      )
      fireEvent.change(locationInput(), { target: { value: 'Porto' } })

      // Same URL as before, so the page doesn't reset the bar.
      fireEvent.click(crosshair())

      expect(locationInput()).toHaveValue('Current location')
    })

    it('says so when location access is blocked, without searching', () => {
      stubGeolocation({ code: 1 })
      const onSearch = vi.fn()
      render(<SearchBar onSearch={onSearch} />)

      fireEvent.click(crosshair())

      expect(screen.getByRole('status')).toHaveTextContent(blocked)
      expect(onSearch).not.toHaveBeenCalled()
    })

    it.each([
      ['unavailable', 2],
      ['timed out', 3],
    ])('says so when the position is %s', (_, code) => {
      stubGeolocation({ code })
      render(<SearchBar onSearch={() => {}} />)

      fireEvent.click(crosshair())

      expect(screen.getByRole('status')).toHaveTextContent(unavailable)
    })

    it('is disabled while the browser looks for the position', () => {
      // Never answers, as while the browser is still locating.
      vi.stubGlobal('navigator', {
        geolocation: { getCurrentPosition: vi.fn() },
      })
      render(<SearchBar onSearch={() => {}} />)

      fireEvent.click(crosshair())

      expect(crosshair()).toBeDisabled()
    })

    it('clears its message on the next search', () => {
      stubGeolocation({ code: 1 })
      render(<SearchBar onSearch={() => {}} />)
      fireEvent.click(crosshair())

      fireEvent.submit(locationInput())

      expect(screen.getByRole('status')).toBeEmptyDOMElement()
    })

    it('says so when the browser has no geolocation', () => {
      vi.stubGlobal('navigator', {})
      render(<SearchBar onSearch={() => {}} />)

      fireEvent.click(crosshair())

      expect(screen.getByRole('status')).toHaveTextContent(unavailable)
    })
  })
})

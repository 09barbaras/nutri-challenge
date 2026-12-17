import { describe, expect, it } from 'vitest'
import formatDistance from '../formatDistance'

describe('formatDistance', () => {
  it('shows one decimal below 10 km', () => {
    expect(formatDistance(0.8)).toBe('0.8 km')
    expect(formatDistance(3.25)).toBe('3.3 km')
  })

  it('shows a whole number from 10 km', () => {
    expect(formatDistance(45.6)).toBe('46 km')
    expect(formatDistance(273.9)).toBe('274 km')
  })

  it('switches to a whole number when rounding reaches 10 km', () => {
    expect(formatDistance(9.96)).toBe('10 km')
  })

  it('drops a trailing .0', () => {
    expect(formatDistance(0)).toBe('0 km')
    expect(formatDistance(3)).toBe('3 km')
  })

  it('is empty without a distance', () => {
    expect(formatDistance(null)).toBe('')
    expect(formatDistance(undefined)).toBe('')
  })
})

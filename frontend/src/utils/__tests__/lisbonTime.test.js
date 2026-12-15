import { describe, expect, it } from 'vitest'
import { formatLisbon, toLisbonIso } from '../lisbonTime'

describe('toLisbonIso', () => {
  it('uses +00:00 in winter', () => {
    expect(toLisbonIso('2026-12-16', '10:30')).toBe('2026-12-16T10:30:00+00:00')
  })

  it('uses +01:00 in summer', () => {
    expect(toLisbonIso('2027-07-01', '09:00')).toBe('2027-07-01T09:00:00+01:00')
  })

  it('returns null when the date or time is missing', () => {
    expect(toLisbonIso('', '10:30')).toBeNull()
    expect(toLisbonIso('2026-12-16', '')).toBeNull()
  })
})

describe('formatLisbon', () => {
  it('shows the weekday, date and time in Lisbon', () => {
    expect(formatLisbon('2026-12-16T10:30:00+00:00')).toBe(
      'Wed, 16 Dec 2026 at 10:30',
    )
  })

  it('reads an instant sent in another zone as Lisbon time', () => {
    expect(formatLisbon('2027-07-01T08:00:00Z')).toBe(
      'Thu, 1 Jul 2027 at 09:00',
    )
  })

  it('leaves the year out when asked', () => {
    expect(formatLisbon('2026-12-15T09:00:00+00:00', { year: false })).toBe(
      'Tue, 15 Dec at 09:00',
    )
  })
})

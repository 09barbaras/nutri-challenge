import { describe, expect, it } from 'vitest'
import {
  formatLisbon,
  formatRequestDate,
  formatRequestTime,
  toLisbonIso,
} from '../lisbonTime'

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
    expect(formatLisbon('2026-12-16T10:30:00+00:00', 'en-GB')).toBe(
      'Wed, 16 Dec 2026 at 10:30',
    )
  })

  it('reads an instant sent in another zone as Lisbon time', () => {
    expect(formatLisbon('2027-07-01T08:00:00Z', 'en-GB')).toBe(
      'Thu, 1 Jul 2027 at 09:00',
    )
  })

  it('leaves the year out when asked', () => {
    expect(
      formatLisbon('2026-12-15T09:00:00+00:00', 'en-GB', { year: false }),
    ).toBe('Tue, 15 Dec at 09:00')
  })
})

describe('formatRequestDate', () => {
  it.each([
    ['2025-12-01T10:00:00Z', '1st December 2025'],
    ['2025-12-02T10:00:00Z', '2nd December 2025'],
    ['2025-12-03T10:00:00Z', '3rd December 2025'],
    ['2025-12-04T10:00:00Z', '4th December 2025'],
    ['2025-12-11T10:00:00Z', '11th December 2025'],
    ['2025-12-12T10:00:00Z', '12th December 2025'],
    ['2025-12-13T10:00:00Z', '13th December 2025'],
    ['2025-12-21T10:00:00Z', '21st December 2025'],
    ['2025-12-22T10:00:00Z', '22nd December 2025'],
    ['2025-12-23T10:00:00Z', '23rd December 2025'],
    ['2025-12-31T10:00:00Z', '31st December 2025'],
  ])('formats %s as %s', (iso, expected) => {
    expect(formatRequestDate(iso, 'en-GB')).toBe(expected)
  })

  it('uses the Lisbon date when UTC is still the day before', () => {
    // 23:30 UTC in summer is 00:30 the next day in Lisbon (UTC+1).
    expect(formatRequestDate('2026-07-01T23:30:00Z', 'en-GB')).toBe(
      '2nd July 2026',
    )
  })
})

describe('formatRequestTime', () => {
  it.each([
    ['2025-12-21T09:30:00+00:00', '9:30 am'],
    ['2025-12-21T12:00:00+00:00', '12:00 pm'],
    ['2025-12-21T14:00:00+00:00', '2:00 pm'],
  ])('formats %s as %s', (iso, expected) => {
    expect(formatRequestTime(iso, 'en-GB')).toBe(expected)
  })

  it('uses Lisbon summer time', () => {
    expect(formatRequestTime('2026-07-01T08:30:00Z', 'en-GB')).toBe('9:30 am')
  })
})

describe('in Portuguese (pt-PT)', () => {
  it('writes the card date with a capitalized weekday and "às"', () => {
    expect(formatLisbon('2026-12-16T10:30:00+00:00', 'pt-PT')).toBe(
      'Qua, 16/12/2026 às 10:30',
    )
  })

  it('leaves the year out when asked', () => {
    expect(
      formatLisbon('2026-12-15T09:00:00+00:00', 'pt-PT', { year: false }),
    ).toBe('Ter, 15/12 às 09:00')
  })

  it('writes Saturday with its accent', () => {
    expect(formatLisbon('2026-12-19T09:00:00+00:00', 'pt-PT')).toBe(
      'Sáb, 19/12/2026 às 09:00',
    )
  })

  it('writes the request date without an ordinal', () => {
    expect(formatRequestDate('2025-12-21T10:00:00Z', 'pt-PT')).toBe(
      '21 de dezembro de 2025',
    )
  })

  it('writes the request time on a 24-hour clock, in Lisbon', () => {
    expect(formatRequestTime('2026-07-01T08:30:00Z', 'pt-PT')).toBe('09:30')
    expect(formatRequestTime('2025-12-21T14:00:00+00:00', 'pt-PT')).toBe(
      '14:00',
    )
  })
})

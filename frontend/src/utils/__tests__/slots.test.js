import { describe, expect, it } from 'vitest'
import {
  bookingWindow,
  isBookable,
  lisbonToday,
  timeSlots,
  toDateString,
} from '../slots'

// Tuesday 15 December 2026, 10:07 in Lisbon.
const now = new Date('2026-12-15T10:07:00Z')
const day = (y, m, d) => new Date(y, m - 1, d)

describe('lisbonToday', () => {
  it("returns Lisbon's date, not the browser's", () => {
    // 23:30 UTC on 30 June is already 1 July in Lisbon (summer, +01:00).
    expect(lisbonToday(new Date('2027-06-30T23:30:00Z'))).toBe('2027-07-01')
  })
})

describe('toDateString', () => {
  it('formats a calendar day as YYYY-MM-DD', () => {
    expect(toDateString(day(2026, 1, 5))).toBe('2026-01-05')
  })
})

describe('bookingWindow', () => {
  it('runs from today to the same day 6 months later', () => {
    const { first, last } = bookingWindow(now)

    expect(toDateString(first)).toBe('2026-12-15')
    expect(toDateString(last)).toBe('2027-06-15')
  })

  it('clamps to the end of a shorter month', () => {
    const { last } = bookingWindow(new Date('2026-08-31T10:00:00Z'))

    expect(toDateString(last)).toBe('2027-02-28')
  })
})

describe('isBookable', () => {
  it('allows weekdays from today on', () => {
    expect(isBookable(day(2026, 12, 15), now)).toBe(true)
    expect(isBookable(day(2026, 12, 16), now)).toBe(true)
  })

  it('rejects weekends', () => {
    expect(isBookable(day(2026, 12, 19), now)).toBe(false)
    expect(isBookable(day(2026, 12, 20), now)).toBe(false)
  })

  it('rejects days before today', () => {
    expect(isBookable(day(2026, 12, 14), now)).toBe(false)
  })

  it('allows the last day of the window and nothing after', () => {
    expect(isBookable(day(2027, 6, 15), now)).toBe(true)
    expect(isBookable(day(2027, 6, 16), now)).toBe(false)
  })
})

describe('timeSlots', () => {
  it('lists 30-minute starts from 09:00 that end by 19:00', () => {
    const slots = timeSlots(60)

    expect(slots[0]).toBe('09:00')
    expect(slots.at(-1)).toBe('18:00')
    expect(slots).toHaveLength(19)
  })

  it('lists every slot on a later day', () => {
    expect(timeSlots(60, '2026-12-16', now)).toHaveLength(19)
  })

  it('hides slots that have started when the day is today', () => {
    expect(timeSlots(60, '2026-12-15', now).slice(0, 2)).toEqual([
      '10:30',
      '11:00',
    ])
  })

  it('returns nothing when no slot is left today', () => {
    const evening = new Date('2026-12-15T18:45:00Z')

    expect(timeSlots(30, '2026-12-15', evening)).toEqual([])
  })
})

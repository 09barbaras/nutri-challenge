import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  atLisbonMorning,
  dayButton,
  pickDay,
  renderModal,
  timeOptions,
  timeSelect,
} from '../../../test/appointmentModal.jsx'

// The calendar and the time list: which days and times are offered.

describe('AppointmentModal: date and time', () => {
  atLisbonMorning()

  it('offers 30-minute times from 09:00 that end by 19:00', () => {
    renderModal() // a 30-minute service
    pickDay('December 16th')

    const options = [...timeSelect().options]
    expect(options[0]).toHaveTextContent('Select a time')
    expect(options[0]).toHaveValue('')
    const times = options.slice(1).map((option) => option.value)
    expect(times[0]).toBe('09:00')
    expect(times[1]).toBe('09:30')
    expect(times.at(-1)).toBe('18:30')
    expect(times).toHaveLength(20)
  })

  it('stops earlier for a longer service', () => {
    renderModal({ duration_minutes: 75 })
    pickDay('December 16th')

    const options = [...timeSelect().options]
    expect(options.at(-1).value).toBe('17:30') // 17:30 + 75 min = 18:45
  })

  it('disables weekends and past days', () => {
    renderModal()

    expect(dayButton('December 19th')).toBeDisabled() // Saturday
    expect(dayButton('December 20th')).toBeDisabled() // Sunday
    expect(dayButton('December 14th')).toBeDisabled() // yesterday
    expect(dayButton('December 15th')).toBeEnabled() // today
    expect(dayButton('December 16th')).toBeEnabled()
    expect(
      screen.getByRole('button', { name: /previous month/i }),
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('asks for a date before offering times', () => {
    renderModal()

    expect(timeSelect()).toBeDisabled()
    expect(timeOptions()).toEqual(['Pick a date first'])

    pickDay('December 16th')

    expect(timeSelect()).toBeEnabled()
    expect(timeOptions()[0]).toBe('Select a time')
  })

  it('offers only the times still ahead today', () => {
    renderModal()

    pickDay('December 15th')

    expect(timeOptions().slice(0, 3)).toEqual([
      'Select a time',
      '10:30',
      '11:00',
    ])
  })

  it('says so when no time is left today', () => {
    vi.setSystemTime(new Date('2026-12-15T18:45:00Z'))
    renderModal()

    pickDay('December 15th')

    expect(timeOptions()).toEqual(['No times left today'])
    expect(timeSelect()).toBeDisabled()
  })

  it('clears a time that the new day no longer offers', () => {
    renderModal()
    pickDay('December 16th')
    fireEvent.change(timeSelect(), { target: { value: '09:00' } })

    pickDay('December 15th')

    expect(timeSelect()).toHaveValue('')
  })

  it('keeps a time that the new day also offers', () => {
    renderModal()
    pickDay('December 16th')
    fireEvent.change(timeSelect(), { target: { value: '15:00' } })

    pickDay('December 17th')

    expect(timeSelect()).toHaveValue('15:00')
  })
})

import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { queryWrapper } from '../test/render.jsx'
import { respondWith, service } from '../test/appointmentModal.jsx'
import useAppointmentRequestForm from './useAppointmentRequestForm'

// Tuesday 15 December 2026, 10:07 in Lisbon; only Date is faked.
function renderForm(onSent = vi.fn()) {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T10:07Z') })
  const { wrapper } = queryWrapper()
  const hook = renderHook(() => useAppointmentRequestForm(service, onSent), {
    wrapper,
  })
  vi.useRealTimers()
  return hook.result
}

describe('useAppointmentRequestForm', () => {
  it('starts empty, offering no times until a day is picked', () => {
    const result = renderForm()

    expect(result.current.values).toEqual({
      name: '',
      email: '',
      date: '',
      time: '',
    })
    expect(result.current.slots).toEqual([])
  })

  it("offers the picked day's times, from now on for today", () => {
    const result = renderForm()

    act(() => result.current.setDate('2026-12-15'))

    expect(result.current.slots[0]).toBe('10:30')
  })

  it('keeps the time on a new day only if that day offers it', () => {
    const result = renderForm()
    act(() => result.current.setDate('2026-12-16'))
    act(() => result.current.setField('time', '09:00'))

    act(() => result.current.setDate('2026-12-17'))
    expect(result.current.values.time).toBe('09:00')

    act(() => result.current.setDate('2026-12-15'))
    expect(result.current.values.time).toBe('')
  })

  it('sends the values with the Lisbon start time', async () => {
    const sent = respondWith(201, { appointment_request: { id: 9 } })
    const onSent = vi.fn()
    const result = renderForm(onSent)
    act(() => {
      result.current.setField('name', 'Ana Silva')
      result.current.setField('email', 'ana@example.com')
      result.current.setDate('2026-12-16')
      result.current.setField('time', '10:30')
    })

    act(() => result.current.submit())

    await waitFor(() => expect(onSent).toHaveBeenCalledOnce())
    expect(sent()).toEqual({
      service_id: 5,
      starts_at: '2026-12-16T10:30:00+00:00',
      patient: { name: 'Ana Silva', email: 'ana@example.com' },
    })
  })

  it('gives field errors by field and the rest as a general message', async () => {
    respondWith(422, {
      errors: { 'patient.email': ['is invalid'], service_id: ['gone'] },
    })
    const result = renderForm()

    act(() => result.current.submit())

    await waitFor(() =>
      expect(result.current.errors['patient.email']).toBe('Email is invalid'),
    )
    expect(result.current.general).toBe('This service is no longer available.')
    expect(result.current.sending).toBe(false)
  })
})

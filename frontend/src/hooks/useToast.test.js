import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import useToast from './useToast'

describe('useToast', () => {
  it('starts with no toast', () => {
    const { result } = renderHook(() => useToast())

    expect(result.current.toast).toBeNull()
  })

  it('gives every toast shown a new id, even with the same message', () => {
    const { result } = renderHook(() => useToast())
    const message = { key: 'answer.rejected' }

    act(() => result.current.show(message))
    const first = result.current.toast
    act(() => result.current.show(message))

    expect(result.current.toast.message).toBe(message)
    expect(result.current.toast.id).not.toBe(first.id)
  })

  it('clears the toast on dismiss', () => {
    const { result } = renderHook(() => useToast())

    act(() => result.current.show({ key: 'answer.rejected' }))
    act(() => result.current.dismiss())

    expect(result.current.toast).toBeNull()
  })
})

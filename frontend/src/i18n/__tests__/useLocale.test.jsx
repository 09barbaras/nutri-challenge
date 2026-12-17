import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '..'
import useLocale from '../useLocale'

describe('useLocale', () => {
  afterEach(() => act(() => i18n.changeLanguage('en')))

  it('gives the British English locale for English', () => {
    const { result } = renderHook(() => useLocale())

    expect(result.current).toBe('en-GB')
  })

  it('gives the European Portuguese locale for Portuguese', async () => {
    await act(() => i18n.changeLanguage('pt'))
    const { result } = renderHook(() => useLocale())

    expect(result.current).toBe('pt-PT')
  })

  it('falls back to British English for a language the app lacks', async () => {
    await act(() => i18n.changeLanguage('fr'))
    const { result } = renderHook(() => useLocale())

    expect(result.current).toBe('en-GB')
  })
})

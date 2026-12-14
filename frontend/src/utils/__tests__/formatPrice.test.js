import { describe, expect, it } from 'vitest'
import formatPrice from '../formatPrice'

describe('formatPrice', () => {
  it('formats cents as a currency amount with two decimals', () => {
    expect(formatPrice(2500, 'EUR')).toBe('€25.00')
  })

  it('keeps the cents', () => {
    expect(formatPrice(4599, 'EUR')).toBe('€45.99')
  })

  it('uses the given currency', () => {
    expect(formatPrice(1000, 'USD')).toBe('$10.00')
  })
})

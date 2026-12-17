import { describe, expect, it } from 'vitest'
import formatPrice from '../formatPrice'

describe('formatPrice', () => {
  it('formats cents as a currency amount with two decimals', () => {
    expect(formatPrice(2500, 'EUR', 'en-GB')).toBe('€25.00')
  })

  it('keeps the cents', () => {
    expect(formatPrice(4599, 'EUR', 'en-GB')).toBe('€45.99')
  })

  it('writes the amount the way the locale does', () => {
    expect(formatPrice(2500, 'EUR', 'pt-PT')).toBe('25,00 €')
  })

  it('uses the given currency, as the locale names it', () => {
    expect(formatPrice(1000, 'USD', 'en-GB')).toBe('US$10.00')
  })
})

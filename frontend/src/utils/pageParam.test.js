import { describe, expect, it } from 'vitest'
import { pageFrom, queryString, withPage } from './pageParam'

describe('pageFrom', () => {
  it('reads ?page= as a number', () => {
    expect(pageFrom(new URLSearchParams('page=3'))).toBe(3)
  })

  it.each([
    '',
    'page=',
    'page=abc',
    'page=0',
    'page=-2',
    'page=-1',
    'page=2abc',
    'page=1.5',
    'page=01',
    'page= 2',
  ])('falls back to 1 for "%s"', (search) => {
    expect(pageFrom(new URLSearchParams(search))).toBe(1)
  })
})

describe('withPage', () => {
  it('sets page above 1 and keeps the other params', () => {
    const params = withPage(new URLSearchParams('q=ana'), 2)

    expect(params.toString()).toBe('q=ana&page=2')
  })

  it('leaves page 1 out', () => {
    const params = withPage(new URLSearchParams('q=ana&page=4'), 1)

    expect(params.toString()).toBe('q=ana')
  })

  it('does not change the params it was given', () => {
    const original = new URLSearchParams('page=4')
    withPage(original, 2)

    expect(original.toString()).toBe('page=4')
  })
})

describe('queryString', () => {
  it('prefixes ? when there are params', () => {
    expect(queryString(new URLSearchParams('page=2'))).toBe('?page=2')
  })

  it('is empty when there are none', () => {
    expect(queryString(new URLSearchParams())).toBe('')
  })
})

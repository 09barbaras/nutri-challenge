import { describe, expect, it } from 'vitest'
import { searchFrom, toSearchParams } from '../searchParams'

describe('searchFrom', () => {
  it('reads the term, location and page', () => {
    expect(
      searchFrom(new URLSearchParams('q=ana&location=Porto&page=2')),
    ).toEqual({ q: 'ana', location: 'Porto', position: null, page: 2 })
  })

  it('reads ?lat=&lng= as a position, in numbers', () => {
    expect(
      searchFrom(new URLSearchParams('lat=41.1579&lng=-8.6292')).position,
    ).toEqual({ lat: 41.1579, lng: -8.6292 })
  })

  it.each([
    'lat=41.1',
    'lng=-8.6',
    'lat=abc&lng=-8.6',
    'lat=91&lng=-8.6',
    'lat=41.1&lng=-181',
    'lat=&lng=',
    'lat=Infinity&lng=1',
  ])('has no position for "%s" (the API uses Braga)', (search) => {
    expect(searchFrom(new URLSearchParams(search)).position).toBeNull()
  })

  it('defaults to an empty search on page 1', () => {
    expect(searchFrom(new URLSearchParams(''))).toEqual({
      q: '',
      location: '',
      position: null,
      page: 1,
    })
  })
})

describe('toSearchParams', () => {
  it('keeps only what was given, without a page', () => {
    expect(toSearchParams({ q: 'ana', location: '' })).toEqual({ q: 'ana' })
    expect(toSearchParams({ q: '', location: 'Porto' })).toEqual({
      location: 'Porto',
    })
  })

  it('writes a position as lat and lng', () => {
    expect(
      toSearchParams({ q: 'ana', position: { lat: 41.1579, lng: -8.6292 } }),
    ).toEqual({ q: 'ana', lat: '41.1579', lng: '-8.6292' })
  })
})

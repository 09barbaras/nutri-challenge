import { describe, expect, it } from 'vitest'
import en from '../en.json'
import pt from '../pt.json'

// Every key as a dotted path ("search.submit"), so a key missing from
// either language is named in the failure.
function keyPaths(object, prefix = '') {
  return Object.entries(object).flatMap(([key, value]) =>
    typeof value === 'object'
      ? keyPaths(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  )
}

describe('translation keys', () => {
  it('has every English key in Portuguese', () => {
    const missing = keyPaths(en).filter((key) => !keyPaths(pt).includes(key))

    expect(missing).toEqual([])
  })

  it('has no Portuguese key that English lacks', () => {
    const extra = keyPaths(pt).filter((key) => !keyPaths(en).includes(key))

    expect(extra).toEqual([])
  })
})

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

const englishKeys = keyPaths(en)
const portugueseKeys = keyPaths(pt)

describe('translation keys', () => {
  it('has every English key in Portuguese', () => {
    const missing = englishKeys.filter((key) => !portugueseKeys.includes(key))

    expect(missing).toEqual([])
  })

  it('has no Portuguese key that English lacks', () => {
    const extra = portugueseKeys.filter((key) => !englishKeys.includes(key))

    expect(extra).toEqual([])
  })
})

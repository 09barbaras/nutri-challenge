import { describe, expect, it } from 'vitest'
import { isUnder, queryKeys } from './keys'

describe('queryKeys', () => {
  it('keys a search by its params', () => {
    const search = { q: 'ana', location: '', position: null, page: 2 }

    expect(queryKeys.nutritionists(search)).toEqual(['nutritionists', search])
  })

  it('keys the picker on its own', () => {
    expect(queryKeys.nutritionistPicker()).toEqual(['nutritionist-picker'])
  })

  it("puts a requests page under that nutritionist's requests", () => {
    const all = queryKeys.appointmentRequests('1')
    const page = queryKeys.appointmentRequestsPage('1', 2)

    expect(all).toEqual(['appointment-requests', '1'])
    expect(page).toEqual([...all, 2])
    expect(isUnder(page, all)).toBe(true)
    expect(isUnder(page, queryKeys.appointmentRequests('3'))).toBe(false)
    expect(isUnder(undefined, all)).toBe(false)
  })
})

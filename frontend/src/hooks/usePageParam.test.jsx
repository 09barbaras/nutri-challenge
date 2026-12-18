import { renderHook } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import usePageParam from './usePageParam'

function renderAt(route) {
  const wrapper = ({ children }) => (
    <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
  )
  return renderHook(() => usePageParam(), { wrapper }).result.current
}

describe('usePageParam', () => {
  it('reads the page from ?page=', () => {
    expect(renderAt('/?q=ana&page=3').page).toBe(3)
  })

  it('reads anything but a plain page number as page 1', () => {
    expect(renderAt('/?page=2abc').page).toBe(1)
  })

  it('links to another page with the filters kept', () => {
    const { hrefFor } = renderAt('/?q=ana&location=Porto&page=3')

    expect(hrefFor(4)).toEqual({ search: '?q=ana&location=Porto&page=4' })
  })

  it('leaves ?page= out of the link to page 1', () => {
    const { hrefFor } = renderAt('/?q=ana&page=3')

    expect(hrefFor(1)).toEqual({ search: '?q=ana' })
  })

  it('links to page 1 with no query string when there are no filters', () => {
    const { hrefFor } = renderAt('/?page=3')

    expect(hrefFor(1)).toEqual({ search: '' })
  })
})

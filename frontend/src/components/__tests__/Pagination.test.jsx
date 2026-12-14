import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import Pagination from '../Pagination'

const hrefFor = (page) => `?page=${page}`

function renderPagination(props) {
  render(
    <MemoryRouter>
      <Pagination hrefFor={hrefFor} {...props} />
    </MemoryRouter>,
  )
  return screen.getByRole('navigation', { name: 'Pagination' })
}

describe('Pagination', () => {
  it('shows < numbers > with the current page marked', () => {
    const nav = renderPagination({
      page: 2,
      pages: 3,
      series: [1, { current: 2 }, 3],
    })

    expect(nav).toHaveTextContent('123')
    expect(within(nav).getByText('2')).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: '1' })).toHaveAttribute(
      'href',
      '/?page=1',
    )
    expect(within(nav).getByRole('link', { name: '3' })).toHaveAttribute(
      'href',
      '/?page=3',
    )
  })

  it('links previous and next to the pages around the current one', () => {
    const nav = renderPagination({
      page: 2,
      pages: 3,
      series: [1, { current: 2 }, 3],
    })

    expect(
      within(nav).getByRole('link', { name: 'Previous page' }),
    ).toHaveAttribute('href', '/?page=1')
    expect(
      within(nav).getByRole('link', { name: 'Next page' }),
    ).toHaveAttribute('href', '/?page=3')
  })

  it('shows gaps as an ellipsis, not a link', () => {
    const nav = renderPagination({
      page: 6,
      pages: 12,
      series: [1, 'gap', 5, { current: 6 }, 7, 'gap', 12],
    })

    expect(within(nav).getAllByText('…')).toHaveLength(2)
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['', '1', '5', '7', '12', ''])
  })

  it('disables previous on the first page and next on the last', () => {
    const nav = renderPagination({
      page: 1,
      pages: 1,
      series: [{ current: 1 }],
    })

    expect(nav).toHaveTextContent('1')
    expect(within(nav).queryByRole('link')).not.toBeInTheDocument()
    expect(within(nav).getByLabelText('Previous page')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(within(nav).getByLabelText('Next page')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('scrolls to the top when a page link is clicked', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo')
    const nav = renderPagination({
      page: 1,
      pages: 2,
      series: [{ current: 1 }, 2],
    })

    fireEvent.click(within(nav).getByRole('link', { name: '2' }))

    expect(scrollTo).toHaveBeenCalledWith({ top: 0 })
  })
})

import { fireEvent, screen, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API_URL } from '../../api/client.js'
import { renderWithQuery } from '../../test/render.jsx'
import { server } from '../../test/server.js'
import NutritionistPickerPage from '../NutritionistPickerPage'

const url = `${API_URL}/api/v1/nutritionists/picker`

function renderPage() {
  return renderWithQuery(<NutritionistPickerPage />, {
    route: '/nutritionists',
  })
}

describe('NutritionistPickerPage', () => {
  it('explains that the visitor picks who to act as', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { name: 'Choose a nutritionist' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/no sign-in in this demo/i)).toBeInTheDocument()
  })

  it('links each nutritionist to their requests page, in API order', async () => {
    renderPage()

    const ana = await screen.findByRole('link', { name: /Ana Rodrigues/ })
    const rui = screen.getByRole('link', { name: /Rui Almeida/ })

    expect(ana).toHaveAttribute('href', '/nutritionists/1/requests')
    expect(rui).toHaveAttribute('href', '/nutritionists/2/requests')
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(
      [
        expect.stringContaining('Ana Rodrigues'),
        expect.stringContaining('Rui Almeida'),
      ],
    )
  })

  it('shows each nutritionist’s title and pending count', async () => {
    renderPage()

    const ana = await screen.findByRole('link', { name: /Ana Rodrigues/ })
    const rui = screen.getByRole('link', { name: /Rui Almeida/ })

    expect(within(ana).getByText('Dietitian')).toBeInTheDocument()
    expect(within(ana).getByText('2 pending')).toBeInTheDocument()
    expect(within(rui).getByText('Nutritionist')).toBeInTheDocument()
    expect(within(rui).getByText('No pending')).toBeInTheDocument()
  })

  it('says 1 pending in the singular too', async () => {
    server.use(
      http.get(url, () =>
        HttpResponse.json({
          nutritionists: [
            {
              id: 3,
              name: 'Eva Lima',
              title: 'Dietitian',
              pending_count: 1,
              avatar_url: null,
            },
          ],
        }),
      ),
    )
    renderPage()

    expect(await screen.findByText('1 pending')).toBeInTheDocument()
  })

  it('shows skeleton cards while loading', async () => {
    server.use(
      http.get(url, async () => {
        await delay('infinite')
      }),
    )
    renderPage()

    const loading = screen.getByRole('region', {
      name: 'Loading nutritionists',
    })
    expect(loading).toHaveAttribute('aria-busy', 'true')
    expect(within(loading).getAllByTestId('skeleton-card')).toHaveLength(6)
  })

  it('says when there are no nutritionists', async () => {
    server.use(http.get(url, () => HttpResponse.json({ nutritionists: [] })))
    renderPage()

    expect(await screen.findByText('No nutritionists yet')).toBeInTheDocument()
  })

  it('offers a retry when the API fails', async () => {
    let calls = 0
    server.use(
      http.get(url, () => {
        calls += 1
        return calls === 1
          ? new HttpResponse(null, { status: 500 })
          : HttpResponse.json({ nutritionists: [] })
      }),
    )
    renderPage()

    expect(
      await screen.findByText('Something went wrong loading nutritionists.'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('No nutritionists yet')).toBeInTheDocument()
  })
})

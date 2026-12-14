import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

function jsonResponse(status, body) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
}

describe('App', () => {
  let fetchMock

  beforeEach(() => {
    // Never answers unless a test says otherwise.
    fetchMock = vi.fn(() => new Promise(() => {}))
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders Hello', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Hello' })).toBeInTheDocument()
  })

  it('shows a checking message while waiting', () => {
    render(<App />)

    expect(screen.getByText('Checking API…')).toBeInTheDocument()
  })

  it('shows API: ok when the API is healthy', async () => {
    fetchMock.mockImplementation(() => jsonResponse(200, { status: 'ok' }))

    render(<App />)

    expect(await screen.findByText('API: ok')).toBeInTheDocument()
  })

  it('shows API: unreachable when the API returns an error', async () => {
    fetchMock.mockImplementation(() => jsonResponse(503, { status: 'error' }))

    render(<App />)

    expect(await screen.findByText('API: unreachable')).toBeInTheDocument()
  })

  it('shows API: unreachable when the request fails', async () => {
    fetchMock.mockImplementation(() =>
      Promise.reject(new TypeError('Failed to fetch')),
    )

    render(<App />)

    expect(await screen.findByText('API: unreachable')).toBeInTheDocument()
  })

  it('calls the health endpoint', async () => {
    fetchMock.mockImplementation(() => jsonResponse(200, { status: 'ok' }))

    render(<App />)

    await screen.findByText('API: ok')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/health',
      expect.anything(),
    )
  })
})

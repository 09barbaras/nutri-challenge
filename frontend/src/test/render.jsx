import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

// No retries, so a failed request fails the test at once.
function testQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } })
}

// A fresh client per test, so no cached data leaks between tests.
// `route` is the URL the in-memory router starts at.
export function renderWithQuery(ui, { route = '/' } = {}) {
  const client = testQueryClient()
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

// For renderHook: a fresh client and a wrapper that provides it.
export function queryWrapper() {
  const client = testQueryClient()
  const wrapper = ({ children }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper }
}

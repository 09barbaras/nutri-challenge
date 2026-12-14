// Adds jest-dom matchers (toBeInTheDocument, toHaveTextContent…) to expect.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server.js'

// jsdom doesn't implement scrolling; tests spy on this stub.
window.scrollTo = () => {}

// Any request without a handler fails the test instead of hitting the network.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

// Vitest globals are off, so Testing Library can't clean up on its own.
afterEach(() => {
  cleanup()
  server.resetHandlers()
})

afterAll(() => server.close())

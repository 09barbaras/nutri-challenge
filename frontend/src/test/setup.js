// Adds jest-dom matchers (toBeInTheDocument, toHaveTextContent…) to expect.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server.js'
import { initI18n } from '../i18n'

// The app's translations, always starting in English.
initI18n(undefined, { detect: false })

// jsdom doesn't implement scrolling; tests spy on this stub.
window.scrollTo = () => {}

// jsdom has <dialog> but not showModal()/close(). Like a browser: set
// `open`, hand focus back to the element that had it on close, and fire
// "close". Escape is tested by firing "cancel".
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.previouslyFocused = document.activeElement
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    if (!this.open) return
    this.open = false
    this.previouslyFocused?.focus()
    this.dispatchEvent(new Event('close'))
  }
}

// Any request without a handler fails the test instead of hitting the network.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

// Vitest globals are off, so Testing Library can't clean up on its own.
afterEach(() => {
  cleanup()
  server.resetHandlers()
})

afterAll(() => server.close())

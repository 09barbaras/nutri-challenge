import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Modal from '../Modal'

// The dialog must be closed before the parent unmounts it: closing is what
// makes the browser hand focus back to the button that opened it.
function renderModal() {
  const states = []
  const onClose = vi.fn(() =>
    states.push(document.querySelector('dialog').open),
  )
  render(
    <Modal onClose={onClose}>
      {({ close, titleId }) => (
        <>
          <h2 id={titleId}>Answer request</h2>
          <p>Inside</p>
          <button type="button" onClick={close}>
            Done
          </button>
        </>
      )}
    </Modal>,
  )
  return { onClose, states }
}

// jsdom fires "cancel" but doesn't close; a browser closes unless the
// event is cancelled.
function pressEscape(dialog) {
  const cancel = new Event('cancel', { cancelable: true })
  dialog.dispatchEvent(cancel)
  if (!cancel.defaultPrevented) dialog.close()
}

describe('Modal', () => {
  it('opens as a modal dialog named by the heading its content marks', () => {
    renderModal()

    const dialog = screen.getByRole('dialog', { name: 'Answer request' })
    expect(dialog).toHaveAttribute('open')
    expect(
      screen.getByRole('heading', { name: 'Answer request' }),
    ).toBeInTheDocument()
  })

  it('closes on Escape, closing the dialog first', () => {
    const { states } = renderModal()

    pressEscape(screen.getByRole('dialog'))

    expect(states).toEqual([false])
  })

  it('closes on a click on the backdrop, not inside the dialog', () => {
    const { onClose, states } = renderModal()

    fireEvent.click(screen.getByText('Inside'))
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('dialog'))
    expect(states).toEqual([false])
  })

  it('closes with the Close button, closing the dialog first', () => {
    const { states } = renderModal()

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(states).toEqual([false])
  })

  it('gives its content a way to close it', () => {
    const { states } = renderModal()

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))

    expect(states).toEqual([false])
  })
})

import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  atLisbonMorning,
  renderModal,
} from '../../../test/appointmentModal.jsx'

// The modal shell: what it opens with and how it closes. Times and
// sending are in AppointmentModal.times / .submit tests.

describe('AppointmentModal', () => {
  atLisbonMorning()

  it('opens as a modal dialog naming the nutritionist', () => {
    renderModal()

    const dialog = screen.getByRole('dialog', {
      name: 'Request an appointment with Ana Rodrigues',
    })
    expect(dialog).toHaveAttribute('open')
  })

  it("shows the selected service's name, price and location", () => {
    renderModal()

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Follow-up')
    expect(dialog).toHaveTextContent('€30.00')
    expect(dialog).toHaveTextContent(
      'Clínica Nutri Braga, Avenida da Liberdade 120, Braga',
    )
  })

  it('marks every field as required', () => {
    renderModal()

    for (const label of ['Name', 'Email', 'Time']) {
      expect(screen.getByLabelText(label)).toBeRequired()
    }
  })

  // The dialog must be closed before the parent unmounts it: closing is
  // what makes the browser hand focus back to the button that opened it.
  function closeSpy() {
    const states = []
    const onClose = vi.fn(() =>
      states.push(document.querySelector('dialog').open),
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

  it('closes on Escape, closing the dialog first', () => {
    const { onClose, states } = closeSpy()
    renderModal({ onClose })

    pressEscape(screen.getByRole('dialog'))

    expect(states).toEqual([false])
  })

  it('closes on a click on the backdrop, not inside the dialog', () => {
    const { onClose, states } = closeSpy()
    renderModal({ onClose })

    fireEvent.click(screen.getByLabelText('Name'))
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('dialog'))
    expect(states).toEqual([false])
  })

  it('closes with the Close button, closing the dialog first', () => {
    const { onClose, states } = closeSpy()
    renderModal({ onClose })

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(states).toEqual([false])
  })
})

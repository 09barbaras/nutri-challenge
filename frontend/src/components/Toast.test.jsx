import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Toast from './Toast'

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('announces the message in a status region', () => {
    render(<Toast message="Request rejected" onDismiss={() => {}} />)

    expect(screen.getByRole('status')).toHaveTextContent('Request rejected')
  })

  it('dismisses itself after 4 seconds, not before', () => {
    const onDismiss = vi.fn()
    render(<Toast message="Request rejected" onDismiss={onDismiss} />)

    act(() => vi.advanceTimersByTime(3999))
    expect(onDismiss).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(1))
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('starts the 4 seconds again for a new message', () => {
    const onDismiss = vi.fn()
    const { rerender } = render(
      <Toast message="Request rejected" onDismiss={onDismiss} />,
    )

    act(() => vi.advanceTimersByTime(3000))
    rerender(<Toast message="Request accepted" onDismiss={onDismiss} />)
    act(() => vi.advanceTimersByTime(3000))

    expect(onDismiss).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Request accepted')

    act(() => vi.advanceTimersByTime(1000))
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('starts the 4 seconds again for the same message with a new id', () => {
    const onDismiss = vi.fn()
    const { rerender } = render(
      <Toast id={1} message="Request rejected" onDismiss={onDismiss} />,
    )

    act(() => vi.advanceTimersByTime(3000))
    rerender(<Toast id={2} message="Request rejected" onDismiss={onDismiss} />)
    act(() => vi.advanceTimersByTime(3000))
    expect(onDismiss).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(1000))
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('replaces the message for a new id, so it is announced again', () => {
    const { rerender } = render(
      <Toast id={1} message="Request rejected" onDismiss={() => {}} />,
    )
    const first = screen.getByText('Request rejected')

    rerender(<Toast id={2} message="Request rejected" onDismiss={() => {}} />)

    expect(screen.getByText('Request rejected')).not.toBe(first)
  })

  it('keeps its 4 seconds when the same toast is translated', () => {
    const onDismiss = vi.fn()
    const { rerender } = render(
      <Toast id={1} message="Request rejected" onDismiss={onDismiss} />,
    )

    act(() => vi.advanceTimersByTime(3000))
    rerender(<Toast id={1} message="Pedido recusado" onDismiss={onDismiss} />)
    act(() => vi.advanceTimersByTime(1000))

    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('keeps an empty status region without a message, ready to announce', () => {
    const onDismiss = vi.fn()
    render(<Toast message={null} onDismiss={onDismiss} />)

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    act(() => vi.advanceTimersByTime(5000))
    expect(onDismiss).not.toHaveBeenCalled()
  })
})

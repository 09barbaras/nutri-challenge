import { CircleCheck } from 'lucide-react'
import { useEffect, useRef } from 'react'

const SHOWN_FOR_MS = 4000

// A short confirmation ("Request rejected") at the top right, just below
// the 60px header; full width (with a margin) on small screens. The status
// region (<output>) is always there, so screen readers announce each new
// message. It goes away on its own: `onDismiss` runs 4 s after a message
// appears, and a new message starts the 4 s again.
function Toast({ message, onDismiss }) {
  // The latest onDismiss, so a parent re-render doesn't restart the timer.
  const dismiss = useRef(onDismiss)
  useEffect(() => {
    dismiss.current = onDismiss
  })

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => dismiss.current(), SHOWN_FOR_MS)
    return () => clearTimeout(timer)
  }, [message])

  return (
    <output className="pointer-events-none fixed inset-x-4 top-19 z-50 flex justify-end sm:left-auto">
      {message && (
        <p className="flex w-full items-center gap-2 rounded-card border-l-4 border-accent-500 bg-surface px-4 py-3 text-sm text-ink shadow-lg sm:w-auto sm:min-w-64">
          <CircleCheck
            aria-hidden="true"
            className="size-5 shrink-0 text-brand-text"
          />
          {message}
        </p>
      )}
    </output>
  )
}

export default Toast

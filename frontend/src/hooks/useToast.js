import { useCallback, useRef, useState } from 'react'

// The toast a page shows: { id, message } or null. Every show gets a new
// id, so the same message shown twice in a row still restarts the Toast's
// timer and is announced again.
export default function useToast() {
  const [toast, setToast] = useState(null)
  const lastId = useRef(0)

  const show = useCallback((message) => {
    lastId.current += 1
    setToast({ id: lastId.current, message })
  }, [])
  const dismiss = useCallback(() => setToast(null), [])

  return { toast, show, dismiss }
}

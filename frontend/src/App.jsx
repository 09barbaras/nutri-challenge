import { useEffect, useState } from 'react'
import { getHealth } from './api/client'

const STATUS_TEXT = {
  checking: 'Checking API…',
  ok: 'API: ok',
  unreachable: 'API: unreachable',
}

function App() {
  const [status, setStatus] = useState('checking')

  useEffect(() => {
    // Ignore a late answer if the page has gone away in the meantime.
    let ignore = false

    getHealth()
      .then(() => {
        if (!ignore) setStatus('ok')
      })
      .catch(() => {
        if (!ignore) setStatus('unreachable')
      })

    return () => {
      ignore = true
    }
  }, [])

  return (
    <main>
      <h1>Hello</h1>
      <p>{STATUS_TEXT[status]}</p>
    </main>
  )
}

export default App

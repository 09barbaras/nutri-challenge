import { useState } from 'react'
import Button from './Button'

// The controls in the green band. Searches only on Enter or the Search
// button, never while typing. The location input joins it in F5.1.
function SearchBar({ term = '', onSearch }) {
  const [value, setValue] = useState(term)

  function handleSubmit(event) {
    event.preventDefault()
    onSearch(value.trim())
  }

  return (
    <search>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 md:flex-row md:gap-4"
      >
        <input
          type="search"
          aria-label="Name or service"
          placeholder="Name, service…"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="h-11 min-w-0 rounded-card bg-surface px-5 text-sm text-ink shadow-control placeholder:text-placeholder md:flex-1"
        />
        <Button type="submit" className="px-6 shadow-control md:w-34">
          Search
        </Button>
      </form>
    </search>
  )
}

export default SearchBar

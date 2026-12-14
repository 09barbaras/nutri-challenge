import { useState } from 'react'

// The controls in the green band. Searches only on Enter or the Search
// button, never while typing. The location input joins it in F1.8.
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
          placeholder="Name, service, online appointment…"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="h-11 min-w-0 rounded-card md:flex-1 bg-surface px-5 text-sm text-ink placeholder:text-placeholder"
        />
        <button
          type="submit"
          className="h-11 rounded-card bg-accent-500 px-6 text-sm text-white md:w-34"
        >
          Search
        </button>
      </form>
    </search>
  )
}

export default SearchBar

function initials(name) {
  const words = name.trim().split(/\s+/)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

// A person's photo, or their initials in a circle when there is none.
// Decorative: the name is always shown next to it. `className` sets the
// size (and the initials' text size).
function Avatar({ name, url, className = 'size-18 text-xl' }) {
  if (url) {
    return (
      <img
        src={url}
        alt=""
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-brand-tint font-semibold text-brand-text ${className}`}
    >
      {initials(name)}
    </span>
  )
}

export default Avatar

function initials(name) {
  const words = name.trim().split(/\s+/)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

// Initials colours: a light tint (search and picker cards) or solid green
// (mockup 2's request cards).
const TONES = {
  tint: 'bg-brand-tint text-brand-text',
  solid: 'bg-brand-text text-white',
}

// A person's photo, or their initials in a circle when there is none.
// Decorative: the name is always shown next to it. `className` sets the
// size (and the initials' text size).
function Avatar({ name, url, tone = 'tint', className = 'size-18 text-xl' }) {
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
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${TONES[tone]} ${className}`}
    >
      {initials(name)}
    </span>
  )
}

export default Avatar

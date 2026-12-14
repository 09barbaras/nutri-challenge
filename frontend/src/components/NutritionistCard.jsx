import { useId } from 'react'

// A search result, sized like mockup 1 at ~1000px. The services block
// (name, price, location) joins it in F1.4.

function initials(name) {
  const words = name.trim().split(/\s+/)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

function Avatar({ name, url }) {
  if (url) {
    // Decorative: the name is right next to it.
    return (
      <img
        src={url}
        alt=""
        className="size-18 shrink-0 rounded-full object-cover"
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-18 shrink-0 items-center justify-center rounded-full bg-brand-tint text-xl font-semibold text-brand-text"
    >
      {initials(name)}
    </span>
  )
}

// Focusable but inert until the feature behind it exists (F2.1 wires
// Schedule). A styled tooltip shows on hover and on keyboard focus, and
// screen readers get it as the button's description.
function ComingSoonButton({ className, children }) {
  const tooltipId = useId()

  return (
    <span className="group relative block">
      <button
        type="button"
        aria-disabled="true"
        aria-describedby={tooltipId}
        className={`h-8 w-full cursor-not-allowed rounded-card px-4 text-xs md:w-56.5 ${className}`}
      >
        {children}
      </button>
      <span
        id={tooltipId}
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-card bg-ink px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
      >
        Coming soon
      </span>
    </span>
  )
}

function NutritionistCard({ nutritionist }) {
  const {
    name,
    title,
    license_number: licenseNumber,
    avatar_url: avatarUrl,
  } = nutritionist

  return (
    <article className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card md:flex-row md:items-start md:px-8">
      <div className="flex flex-1 items-center gap-6">
        <Avatar name={name} url={avatarUrl} />
        <div>
          <h2 className="text-xl text-brand-text">{name}</h2>
          <p className="text-[13px] text-ink-muted">
            {title} • {licenseNumber}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <ComingSoonButton className="bg-accent-tint text-accent-500">
          Schedule appointment
        </ComingSoonButton>
        <ComingSoonButton className="bg-brand-tint text-brand-text">
          Personal page
        </ComingSoonButton>
      </div>
    </article>
  )
}

export default NutritionistCard

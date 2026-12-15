import { useId, useState } from 'react'
import { Banknote, Briefcase, MapPin } from 'lucide-react'
import formatPrice from '../utils/formatPrice'
import AppointmentModal from './AppointmentModal'
import ServiceSelect from './ServiceSelect'

// A search result, sized like mockup 1 at ~1000px: identity and buttons
// on top, the selected service's location, name and price below (the
// first service until the guest picks another).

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

// Focusable but inert until the feature behind it exists (Personal page
// has none yet). A styled tooltip shows on hover and on keyboard focus, and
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

// One labelled row of the service details. The label is for screen
// readers; sighted users get the icon.
function Detail({ label, icon: Icon, className = '', children }) {
  return (
    <div className={`flex gap-2 ${className}`}>
      <dt className="sr-only">{label}</dt>
      <Icon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-brand-500"
        strokeWidth={1.5}
      />
      <dd>{children}</dd>
    </div>
  )
}

// The location's name leads when it has one; otherwise the address does.
function LocationLines({ location }) {
  const [first, ...rest] = [
    location.name,
    location.address,
    location.city,
  ].filter(Boolean)

  return (
    <>
      <p className="font-semibold text-brand-text">{first}</p>
      {rest.map((line, index) => (
        <p key={index} className="mt-2 text-ink">
          {line}
        </p>
      ))}
    </>
  )
}

function ServiceDetails({ services, service, onSelect }) {
  return (
    // Mobile: one column. md+: location on the left spanning two rows,
    // service and price stacked on the right, like the mockup.
    <dl className="grid content-start gap-x-4 gap-y-2 text-xs md:grid-cols-2 md:grid-rows-[auto_1fr] md:pl-24">
      <Detail
        label="Location"
        icon={MapPin}
        className="mb-2 md:row-span-2 md:mb-0"
      >
        <LocationLines location={service.location} />
      </Detail>
      <Detail label="Service" icon={Briefcase} className="md:self-start">
        <ServiceSelect
          services={services}
          value={service.id}
          onChange={onSelect}
        />
      </Detail>
      <Detail label="Price" icon={Banknote} className="md:self-start">
        <span className="text-ink">
          {formatPrice(service.price_cents, service.currency)}
        </span>
      </Detail>
    </dl>
  )
}

function NutritionistCard({ nutritionist }) {
  const {
    name,
    title,
    license_number: licenseNumber,
    avatar_url: avatarUrl,
    services = [],
  } = nutritionist
  const [selectedId, setSelectedId] = useState(services[0]?.id)
  const selected =
    services.find((service) => service.id === selectedId) ?? services[0]
  const [scheduling, setScheduling] = useState(false)

  return (
    <article className="flex flex-col gap-6 rounded-card bg-surface p-6 shadow-card md:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start">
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
          <button
            type="button"
            disabled={!selected}
            onClick={() => setScheduling(true)}
            className="h-8 w-full rounded-card bg-accent-tint px-4 text-xs text-accent-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-60 md:w-56.5"
          >
            Schedule appointment
          </button>
          <ComingSoonButton className="bg-brand-tint text-brand-text">
            Personal page
          </ComingSoonButton>
        </div>
      </div>

      {selected && (
        <ServiceDetails
          services={services}
          service={selected}
          onSelect={setSelectedId}
        />
      )}

      {scheduling && (
        <AppointmentModal
          nutritionist={nutritionist}
          service={selected}
          onClose={() => setScheduling(false)}
        />
      )}
    </article>
  )
}

export default NutritionistCard

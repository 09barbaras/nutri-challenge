import { useState } from 'react'
import { Banknote, Briefcase, MapPin } from 'lucide-react'
import formatPrice from '../utils/formatPrice'
import AppointmentModal from './AppointmentModal'
import ComingSoonButton from './ComingSoonButton'
import Avatar from './Avatar'
import ServiceSelect from './ServiceSelect'

// A search result in three columns: who (avatar, name, title), where
// (the selected service's location) and what (service, price and the
// buttons). The first service shows until the patient picks another. On
// mobile the columns stack, so the buttons end the card.

// One labelled row of the service details. The label is for screen
// readers; sighted users get the icon.
function Detail({ label, icon: Icon, children }) {
  return (
    <div className="flex gap-2">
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

function Service({ services, service, onSelect }) {
  return (
    <dl className="flex flex-col gap-2 text-xs">
      <Detail label="Service" icon={Briefcase}>
        <ServiceSelect
          services={services}
          value={service.id}
          onChange={onSelect}
        />
      </Detail>
      <Detail label="Price" icon={Banknote}>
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

  // The third column is as wide as the buttons were (226px).
  return (
    <article className="grid gap-6 rounded-card bg-surface p-6 shadow-card md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_14.125rem] md:gap-8 md:px-8">
      <div className="flex items-center gap-6 md:items-start">
        <Avatar name={name} url={avatarUrl} />
        <div className="min-w-0">
          <h2 className="text-xl text-brand-text">{name}</h2>
          <p className="text-[13px] text-ink-muted">
            {title} • {licenseNumber}
          </p>
        </div>
      </div>

      {/* Always rendered from md up, so the third column stays the third;
          hidden on mobile when empty, so it adds no gap. */}
      <dl className={`text-xs ${selected ? '' : 'max-md:hidden'}`}>
        {selected && (
          <Detail label="Location" icon={MapPin}>
            <LocationLines location={selected.location} />
          </Detail>
        )}
      </dl>

      <div className="flex flex-col gap-6">
        {selected && (
          <Service
            services={services}
            service={selected}
            onSelect={setSelectedId}
          />
        )}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={!selected}
            onClick={() => setScheduling(true)}
            className="h-8 w-full rounded-card bg-accent-tint px-4 text-xs text-accent-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Schedule appointment
          </button>
          <ComingSoonButton
            className="block w-full"
            buttonClassName="h-8 w-full rounded-card bg-brand-tint px-4 text-xs text-brand-text"
          >
            Personal page
          </ComingSoonButton>
        </div>
      </div>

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

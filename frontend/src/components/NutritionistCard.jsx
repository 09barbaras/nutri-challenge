import { useState } from 'react'
import { Banknote, Briefcase, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useLocale from '../i18n/useLocale'
import formatDistance from '../utils/formatDistance'
import formatPrice from '../utils/formatPrice'
import AppointmentModal from './AppointmentModal'
import ComingSoonButton from './ComingSoonButton'
import Avatar from './Avatar'
import ServiceSelect from './ServiceSelect'

// A search result, like mockup 1 at ~1000px, in three columns: avatar,
// info (name and title, then the selected service's location, name and
// price below), and the buttons. The first service shows until the
// patient picks another. On mobile the avatar stays beside the name, and
// the details and the buttons stack under them, buttons last.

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
// Searched from a location, the last line (the city) ends with the
// distance to it.
function LocationLines({ location, distanceKm }) {
  const locale = useLocale()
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
          {index === rest.length - 1 && distanceKm != null && (
            <span className="text-ink-muted">
              {' · '}
              {formatDistance(distanceKm, locale)}
            </span>
          )}
        </p>
      ))}
    </>
  )
}

function ServiceDetails({ services, service, onSelect, className }) {
  const { t } = useTranslation()
  const locale = useLocale()

  return (
    // Mobile: one column. md+: location on the left spanning two rows,
    // service and price stacked on the right, like the mockup. lg+: a
    // fixed-width location column, so service and price start at the same
    // place on every card, well clear of the address.
    <dl
      className={`grid content-start gap-x-8 gap-y-2 text-xs md:grid-cols-2 lg:grid-cols-[18rem_minmax(0,1fr)] md:grid-rows-[auto_1fr] ${className}`}
    >
      <Detail
        label={t('card.location')}
        icon={MapPin}
        className="mb-2 md:row-span-2 md:mb-0"
      >
        <LocationLines
          location={service.location}
          distanceKm={service.distance_km}
        />
      </Detail>
      <Detail
        label={t('card.service')}
        icon={Briefcase}
        className="md:self-start"
      >
        <ServiceSelect
          services={services}
          value={service.id}
          onChange={onSelect}
        />
      </Detail>
      <Detail label={t('card.price')} icon={Banknote} className="md:self-start">
        <span className="text-ink">
          {formatPrice(service.price_cents, service.currency, locale)}
        </span>
      </Detail>
    </dl>
  )
}

function NutritionistCard({ nutritionist }) {
  const { t } = useTranslation()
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

  // md+: avatar | info | buttons, the buttons as wide as before (226px).
  // The details sit in the info column under the name, so they line up
  // with it as before.
  return (
    <article className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-6 rounded-card bg-surface p-6 shadow-card md:grid-cols-[auto_minmax(0,1fr)_14.125rem] md:px-8">
      <Avatar name={name} url={avatarUrl} />
      <div className="min-w-0">
        <h2 className="text-xl text-brand-text">{name}</h2>
        <p className="text-[13px] text-ink-muted">
          {title} • {licenseNumber}
        </p>
      </div>

      {selected && (
        <ServiceDetails
          services={services}
          service={selected}
          onSelect={setSelectedId}
          className="col-span-2 md:col-span-1 md:col-start-2 md:row-start-2"
        />
      )}

      <div className="col-span-2 flex flex-col gap-2 self-start md:col-span-1 md:col-start-3 md:row-span-2 md:row-start-1">
        <button
          type="button"
          disabled={!selected}
          onClick={() => setScheduling(true)}
          className="h-8 w-full rounded-card bg-accent-tint px-4 text-xs text-accent-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {t('card.schedule')}
        </button>
        <ComingSoonButton
          className="block w-full"
          buttonClassName="h-8 w-full rounded-card bg-brand-tint px-4 text-xs text-brand-text"
        >
          {t('card.personalPage')}
        </ComingSoonButton>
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

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Avatar from '../../../components/ui/Avatar'
import ComingSoonButton from '../../../components/ui/ComingSoonButton'
import AppointmentModal from '../AppointmentModal/AppointmentModal'
import ServiceDetails from './ServiceDetails'

// A search result, like mockup 1 at ~1000px, in three columns: avatar,
// info (name and title, then the selected service's location, name and
// price below), and the buttons. The first service shows until the
// patient picks another. On mobile the avatar stays beside the name, and
// the details and the buttons stack under them, buttons last.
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

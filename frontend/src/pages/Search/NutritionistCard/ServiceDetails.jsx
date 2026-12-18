import { Banknote, Briefcase, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useLocale from '../../../i18n/useLocale'
import formatPrice from '../../../utils/formatPrice'
import CardDetail from './CardDetail'
import LocationLines from './LocationLines'
import ServiceSelect from './ServiceSelect'

// The selected service's location, name (a picker when there are
// several) and price.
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
      <CardDetail
        label={t('card.location')}
        icon={MapPin}
        className="mb-2 md:row-span-2 md:mb-0"
      >
        <LocationLines
          location={service.location}
          distanceKm={service.distance_km}
        />
      </CardDetail>
      <CardDetail
        label={t('card.service')}
        icon={Briefcase}
        className="md:self-start"
      >
        <ServiceSelect
          services={services}
          value={service.id}
          onChange={onSelect}
        />
      </CardDetail>
      <CardDetail
        label={t('card.price')}
        icon={Banknote}
        className="md:self-start"
      >
        <span className="text-ink">
          {formatPrice(service.price_cents, service.currency, locale)}
        </span>
      </CardDetail>
    </dl>
  )
}

export default ServiceDetails

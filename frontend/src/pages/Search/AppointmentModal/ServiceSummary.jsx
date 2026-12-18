import { useTranslation } from 'react-i18next'
import useLocale from '../../../i18n/useLocale'
import formatPrice from '../../../utils/formatPrice'

// The service picked on the card: name, price and where.
function ServiceSummary({ service }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const { location } = service
  const place = [location.name, location.address, location.city]
    .filter(Boolean)
    .join(', ')

  return (
    <dl className="mt-2 space-y-0.5 text-xs text-ink-muted">
      <div className="flex gap-1">
        <dt className="sr-only">{t('card.service')}</dt>
        <dd>
          {service.name} ·{' '}
          {formatPrice(service.price_cents, service.currency, locale)}
        </dd>
      </div>
      <div>
        <dt className="sr-only">{t('card.location')}</dt>
        <dd>{place}</dd>
      </div>
    </dl>
  )
}

export default ServiceSummary

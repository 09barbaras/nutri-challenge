import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'

// Picks which of a nutritionist's services the card shows, styled as text
// plus a chevron, like the mockup. A native <select> is as wide as its
// longest option, so the chevron would sit further from short names: the
// name is shown in a span, and the real <select> covers name and chevron,
// invisible, so keyboard, screen readers and mobile pickers work as usual.
// One service: plain text.
function ServiceSelect({ services, value, onChange }) {
  const { t } = useTranslation()
  if (services.length === 1) {
    return <span className="text-ink">{services[0].name}</span>
  }

  const selected = services.find((service) => service.id === value)

  return (
    <span className="relative inline-flex items-center gap-1 rounded-sm text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-500">
      <span aria-hidden="true">{selected?.name}</span>
      <select
        aria-label={t('card.service')}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="absolute inset-0 cursor-pointer appearance-none opacity-0"
      >
        {services.map((service) => (
          <option key={service.id} value={service.id}>
            {service.name}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none size-4"
        strokeWidth={1.5}
      />
    </span>
  )
}

export default ServiceSelect

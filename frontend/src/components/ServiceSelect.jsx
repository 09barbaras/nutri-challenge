import { ChevronDown } from 'lucide-react'

// Picks which of a nutritionist's services the card shows. A native
// <select> styled as text plus a chevron, like the mockup, so keyboard,
// screen readers and mobile pickers work as usual. One service: plain text.
function ServiceSelect({ services, value, onChange }) {
  if (services.length === 1) {
    return <span className="text-ink">{services[0].name}</span>
  }

  return (
    <span className="relative inline-flex items-center">
      <select
        aria-label="Service"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="cursor-pointer appearance-none bg-transparent pr-5 text-ink focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      >
        {services.map((service) => (
          <option key={service.id} value={service.id}>
            {service.name}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-0 size-4 text-ink"
        strokeWidth={1.5}
      />
    </span>
  )
}

export default ServiceSelect

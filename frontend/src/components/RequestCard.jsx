import { Calendar, Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useLocale from '../i18n/useLocale'
import { formatRequestDate, formatRequestTime } from '../utils/lisbonTime'
import Avatar from './Avatar'

// Mockup 2's request card: patient, service, date and time, and a footer
// with Answer request. Bordered, no shadow.
const CARD = 'flex flex-col rounded-card border border-border bg-surface'

function When({ icon: Icon, children }) {
  return (
    <p className="flex items-center gap-2 text-[13px] whitespace-nowrap">
      <Icon
        aria-hidden="true"
        className="size-4 shrink-0 text-brand-text"
        strokeWidth={1.5}
      />
      {children}
    </p>
  )
}

function RequestCard({ request, onAnswer }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const { patient, service, starts_at: startsAt } = request

  return (
    <article className={`${CARD} text-ink`}>
      <div className="flex flex-1 gap-3 p-4">
        <Avatar
          name={patient.name}
          tone="solid"
          className="size-12 text-base"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="truncate text-xl">{patient.name}</h3>
          <p className="mb-4 text-[11px]">{service.name}</p>
          <When icon={Calendar}>{formatRequestDate(startsAt, locale)}</When>
          <When icon={Clock}>{formatRequestTime(startsAt, locale)}</When>
        </div>
      </div>
      <div className="border-t border-border">
        <button
          type="button"
          onClick={() => onAnswer(request)}
          className="h-10 w-full rounded-b-card text-[13px] font-semibold text-brand-text hover:bg-brand-tint"
        >
          {t('requests.answer')}
        </button>
      </div>
    </article>
  )
}

// The same box with grey blocks: for loading and empty carousel slots.
export function RequestCardSkeleton() {
  return (
    <div data-testid="request-skeleton" aria-hidden="true" className={CARD}>
      <div className="flex flex-1 gap-3 p-4">
        <div className="size-12 shrink-0 rounded-full bg-skeleton" />
        <div className="flex flex-1 flex-col gap-2 pt-1">
          <div className="h-4 w-3/4 rounded-card bg-skeleton" />
          <div className="h-3 w-1/2 rounded-card bg-skeleton" />
          <div className="mt-2 h-3 w-2/3 rounded-card bg-skeleton" />
          <div className="h-3 w-1/3 rounded-card bg-skeleton" />
        </div>
      </div>
      <div className="flex h-10 items-center justify-center border-t border-border">
        <div className="h-3 w-24 rounded-card bg-skeleton" />
      </div>
    </div>
  )
}

export default RequestCard

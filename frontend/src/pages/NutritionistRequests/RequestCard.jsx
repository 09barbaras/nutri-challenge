import { Calendar, Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Avatar from '../../components/ui/Avatar'
import useLocale from '../../i18n/useLocale'
import { formatRequestDate, formatRequestTime } from '../../utils/lisbonTime'
import IconLine from './IconLine'
import { CARD } from './styles'

const WHEN = 'text-[13px] whitespace-nowrap'

// Mockup 2's request card: patient, service, date and time, and a footer
// with Answer request. Bordered, no shadow.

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
          <IconLine icon={Calendar} className={WHEN}>
            {formatRequestDate(startsAt, locale)}
          </IconLine>
          <IconLine icon={Clock} className={WHEN}>
            {formatRequestTime(startsAt, locale)}
          </IconLine>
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

export default RequestCard

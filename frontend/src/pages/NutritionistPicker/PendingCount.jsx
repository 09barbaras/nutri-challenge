import { useTranslation } from 'react-i18next'

// How many upcoming pending requests the nutritionist has, as a badge.
function PendingCount({ count }) {
  const { t } = useTranslation()

  if (count === 0) {
    return (
      <span className="text-xs text-ink-muted">{t('picker.noPending')}</span>
    )
  }

  return (
    <span className="rounded-full bg-brand-tint px-3 py-0.5 text-xs font-semibold text-brand-text">
      {t('picker.pending', { count })}
    </span>
  )
}

export default PendingCount

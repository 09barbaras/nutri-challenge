import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { getNutritionistPicker } from '../api/client.js'
import Avatar from '../components/Avatar'
import { LoadError, Message } from '../components/Message'

// The app has no sign-in (per the brief), so a visitor picks which
// nutritionist to act as. No mockup: cards in a 3-up grid, styled like
// mockup 2's request cards, so more fit on screen at once.

const GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
const CARD =
  'flex flex-col items-center gap-3 rounded-card border border-border bg-surface p-6 text-center'

function SkeletonCard() {
  return (
    <div data-testid="skeleton-card" className={CARD}>
      <div className="size-14 rounded-full bg-skeleton" />
      <div className="h-4 w-32 rounded-card bg-skeleton" />
      <div className="h-3 w-20 rounded-card bg-skeleton" />
      <div className="h-5 w-24 rounded-full bg-skeleton" />
    </div>
  )
}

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

function NutritionistLink({ nutritionist }) {
  const { id, name, title, avatar_url: avatarUrl } = nutritionist

  return (
    <Link
      to={`/nutritionists/${id}/requests`}
      className={`${CARD} transition-colors hover:border-brand-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500`}
    >
      <Avatar name={name} url={avatarUrl} className="size-14 text-lg" />
      <span>
        <span className="block text-lg text-brand-text">{name}</span>
        <span className="block text-[13px] text-ink-muted">{title}</span>
      </span>
      <PendingCount count={nutritionist.pending_count} />
    </Link>
  )
}

function Nutritionists() {
  const { t } = useTranslation()
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['nutritionist-picker'],
    queryFn: getNutritionistPicker,
  })

  if (isPending) {
    return (
      <section
        aria-busy="true"
        aria-label={t('picker.loading')}
        className={GRID}
      >
        {Array.from({ length: 6 }, (_, index) => (
          <SkeletonCard key={index} />
        ))}
      </section>
    )
  }

  if (isError) {
    return (
      <LoadError message={t('picker.loadError')} onRetry={() => refetch()} />
    )
  }

  if (data.length === 0) {
    return (
      <Message>
        <p>{t('picker.empty')}</p>
      </Message>
    )
  }

  return (
    <ul className={GRID}>
      {data.map((nutritionist) => (
        <li key={nutritionist.id} className="grid">
          <NutritionistLink nutritionist={nutritionist} />
        </li>
      ))}
    </ul>
  )
}

function NutritionistPickerPage() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto max-w-page px-4 py-6">
      <h1 className="text-lg font-light">{t('picker.title')}</h1>
      <p className="mb-4 text-[11px] text-ink-muted">{t('picker.intro')}</p>
      <Nutritionists />
    </div>
  )
}

export default NutritionistPickerPage

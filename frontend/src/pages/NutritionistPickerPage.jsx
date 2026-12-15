import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { getNutritionistPicker } from '../api/client.js'
import Avatar from '../components/Avatar'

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

function Message({ children }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-card bg-surface p-8 text-center shadow-card">
      {children}
    </div>
  )
}

function PendingCount({ count }) {
  if (count === 0) {
    return <span className="text-xs text-ink-muted">No pending</span>
  }

  return (
    <span className="rounded-full bg-brand-tint px-3 py-0.5 text-xs font-semibold text-brand-text">
      {count} pending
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
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['nutritionist-picker'],
    queryFn: getNutritionistPicker,
  })

  if (isPending) {
    return (
      <section
        aria-busy="true"
        aria-label="Loading nutritionists"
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
      <Message>
        <p>Something went wrong loading nutritionists.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="h-8 rounded-card bg-accent-500 px-6 text-sm text-white"
        >
          Try again
        </button>
      </Message>
    )
  }

  if (data.length === 0) {
    return (
      <Message>
        <p>No nutritionists yet</p>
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
  return (
    <div className="mx-auto max-w-page px-4 py-6">
      <h1 className="text-lg font-light">Choose a nutritionist</h1>
      <p className="mb-4 text-[11px] text-ink-muted">
        There&apos;s no sign-in in this demo: pick who to act as.
      </p>
      <Nutritionists />
    </div>
  )
}

export default NutritionistPickerPage

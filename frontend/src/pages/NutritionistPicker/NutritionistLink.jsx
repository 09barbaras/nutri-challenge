import { Link } from 'react-router'
import Avatar from '../../components/ui/Avatar'
import PendingCount from './PendingCount'
import { CARD } from './styles'

// A picker card: the nutritionist and their pending count, linking to
// their requests page.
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

export default NutritionistLink

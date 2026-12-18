import { useTranslation } from 'react-i18next'
import LoadError from '../../components/ui/LoadError'
import Message from '../../components/ui/Message'
import useNutritionistPicker from '../../queries/useNutritionistPicker'
import NutritionistLink from './NutritionistLink'
import PickerSkeletonCard from './PickerSkeletonCard'
import { GRID } from './styles'

// Enough skeleton cards to fill two rows of the widest grid.
const SKELETONS = 6

// Every nutritionist as a card: skeletons while loading, the error with
// Try again, the empty state, or the grid.
function PickerGrid() {
  const { t } = useTranslation()
  const { data, isPending, isError, refetch } = useNutritionistPicker()

  if (isPending) {
    return (
      <section
        aria-busy="true"
        aria-label={t('picker.loading')}
        className={GRID}
      >
        {Array.from({ length: SKELETONS }, (_, index) => (
          <PickerSkeletonCard key={index} />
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

export default PickerGrid

import { useTranslation } from 'react-i18next'
import PickerGrid from './PickerGrid'

// The app has no sign-in (per the brief), so a visitor picks which
// nutritionist to act as. No mockup: cards in a 3-up grid, styled like
// mockup 2's request cards, so more fit on screen at once.

function NutritionistPickerPage() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto max-w-page px-4 py-6">
      <h1 className="text-lg font-light">{t('picker.title')}</h1>
      <p className="mb-4 text-[11px] text-ink-muted">{t('picker.intro')}</p>
      <PickerGrid />
    </div>
  )
}

export default NutritionistPickerPage

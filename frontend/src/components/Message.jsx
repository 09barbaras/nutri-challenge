import { useTranslation } from 'react-i18next'
import Button from './Button'

// A centred white panel for a page's empty or error state.
export function Message({ children }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-card bg-surface p-8 text-center shadow-card">
      {children}
    </div>
  )
}

// A failed load: says what didn't load (`message`, a whole sentence, so
// each language can word it) and offers a retry.
export function LoadError({ message, onRetry }) {
  const { t } = useTranslation()

  return (
    <Message>
      <p>{message}</p>
      <Button size="sm" onClick={onRetry} className="px-6">
        {t('common.tryAgain')}
      </Button>
    </Message>
  )
}

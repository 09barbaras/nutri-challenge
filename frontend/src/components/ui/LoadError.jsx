import { useTranslation } from 'react-i18next'
import Button from './Button'
import Message from './Message'

// A failed load: says what didn't load (`message`, a whole sentence, so
// each language can word it) and offers a retry.
function LoadError({ message, onRetry }) {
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

export default LoadError

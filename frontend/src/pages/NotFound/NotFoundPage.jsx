import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import Button from '../../components/ui/Button'

// Any URL without a route of its own lands here.
function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto max-w-page px-4 py-6">
      <div className="flex flex-col items-center gap-4 rounded-card bg-surface p-8 text-center shadow-card">
        <h1 className="text-xl font-semibold">{t('notFound.title')}</h1>
        <Button as={Link} to="/" size="sm" className="px-6">
          {t('notFound.back')}
        </Button>
      </div>
    </div>
  )
}

export default NotFoundPage

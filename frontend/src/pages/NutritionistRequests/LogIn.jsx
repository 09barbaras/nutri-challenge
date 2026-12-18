import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import Button from '../../components/ui/Button'

// The API answered 401: as if no one were logged in (the id in the URL is
// no nutritionist). Logging in here means impersonating one on the picker.
function LogIn() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto max-w-page px-4 py-6">
      <div className="flex flex-col items-center gap-4 rounded-card bg-surface p-8 text-center shadow-card">
        <h1 className="text-xl font-semibold">{t('requests.logIn.title')}</h1>
        <p className="text-sm text-ink-muted">{t('requests.logIn.body')}</p>
        <Button as={Link} to="/nutritionists" size="sm" className="px-6">
          {t('requests.logIn.action')}
        </Button>
      </div>
    </div>
  )
}

export default LogIn

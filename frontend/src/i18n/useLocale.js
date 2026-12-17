import { useTranslation } from 'react-i18next'

// The Intl locale for the active language: British English, as the app
// was designed, or European Portuguese.
const INTL_LOCALES = { en: 'en-GB', pt: 'pt-PT' }

function useLocale() {
  const { i18n } = useTranslation()
  return INTL_LOCALES[i18n.resolvedLanguage] ?? INTL_LOCALES.en
}

export default useLocale

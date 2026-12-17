import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'

// Every string the UI shows comes from here (F6). The translations are
// bundled, so i18next is ready before the first render: no loading state,
// no Suspense. English only for now; Portuguese and language detection
// come in F6.4.
i18n.use(initReactI18next).init({
  resources: { en: { translation: en } },
  lng: 'en',
  fallbackLng: 'en',
  initAsync: false,
  // React escapes what it renders.
  interpolation: { escapeValue: false },
})

export default i18n

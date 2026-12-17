import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import pt from './pt.json'

// Every string the UI shows comes from here (F6). The translations are
// bundled, so i18next is ready before the first render: no loading state,
// no Suspense.
i18n.use(initReactI18next)

// The app starts in the language of ?lng, else the one picked before
// (localStorage), else the browser's; English when it has none of ours.
// Tests skip detection and start in English.
export function initI18n({ instance = i18n, detect = true } = {}) {
  // <html lang> follows the language, so screen readers read it right.
  instance.on('languageChanged', () => {
    document.documentElement.lang = instance.resolvedLanguage
  })
  if (detect) instance.use(LanguageDetector)

  instance.init({
    resources: { en: { translation: en }, pt: { translation: pt } },
    supportedLngs: ['en', 'pt'],
    fallbackLng: 'en',
    ...(detect ? {} : { lng: 'en' }),
    detection: {
      order: ['querystring', 'localStorage', 'navigator'],
      lookupQuerystring: 'lng',
      caches: ['localStorage'],
      // pt-BR, pt-PT → pt; en-US → en.
      convertDetectedLanguage: (language) => language.split('-')[0],
    },
    initAsync: false,
    // React escapes what it renders.
    interpolation: { escapeValue: false },
  })
  return instance
}

export default i18n

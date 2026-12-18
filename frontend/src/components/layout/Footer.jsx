import { Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'

// Each language by its own name, so a person finds theirs whatever the
// app is showing.
const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'pt', name: 'Português' },
]

// The minimal footer on every page: the language dropdown (F6). The
// detector saves the pick to localStorage, so a reload keeps it.
function Footer() {
  const { t, i18n } = useTranslation()

  return (
    <footer className="border-t border-border text-ink-muted">
      <div className="mx-auto flex max-w-page justify-end px-4 py-3">
        <div className="relative">
          <select
            aria-label={t('footer.language')}
            value={i18n.resolvedLanguage}
            onChange={(event) => i18n.changeLanguage(event.target.value)}
            className="cursor-pointer appearance-none rounded bg-transparent py-1 pr-6 pl-1 text-[13px] focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            {LANGUAGES.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
          <Globe
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-1 size-4 -translate-y-1/2"
          />
        </div>
      </div>
    </footer>
  )
}

export default Footer

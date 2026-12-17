import i18next from 'i18next'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { initI18n } from '..'

// The app's i18n, with detection, on a fresh instance: the shared one
// the other tests use stays in English.
function detect() {
  const instance = i18next.createInstance()
  initI18n({ instance })
  return instance
}

function browserLanguages(...languages) {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(languages[0])
}

describe('language detection', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    window.history.replaceState({}, '', '/')
    document.documentElement.lang = ''
  })

  it('takes ?lng and remembers it', () => {
    browserLanguages('en-US')
    window.history.replaceState({}, '', '/?lng=pt')

    expect(detect().resolvedLanguage).toBe('pt')
    expect(localStorage.getItem('i18nextLng')).toBe('pt')
  })

  it('takes the remembered language over the browser’s', () => {
    browserLanguages('en-US')
    localStorage.setItem('i18nextLng', 'pt')

    expect(detect().resolvedLanguage).toBe('pt')
  })

  it('reads any Portuguese browser as Portuguese', () => {
    browserLanguages('pt-BR')

    expect(detect().resolvedLanguage).toBe('pt')
  })

  it('falls back to English for a language the app lacks', () => {
    browserLanguages('fr-FR')

    expect(detect().resolvedLanguage).toBe('en')
  })

  it('keeps <html lang> on the active language', async () => {
    browserLanguages('en-US')
    const instance = detect()
    expect(document.documentElement.lang).toBe('en')

    await instance.changeLanguage('pt')

    expect(document.documentElement.lang).toBe('pt')
  })
})

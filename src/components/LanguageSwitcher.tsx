import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { languageByCode, languages } from '../i18n/languages'
import type { LanguageCode } from '../i18n/languages'

export function LanguageSwitcher() {
  const { i18n } = useTranslation()
  const current = String(i18n.resolvedLanguage ?? i18n.language ?? 'en').split('-')[0] as LanguageCode
  const active = languageByCode[current] ? current : 'en'

  useEffect(() => {
    const language = languageByCode[active]
    document.documentElement.lang = active
    document.documentElement.dir = language.dir
  }, [active])

  return (
    <label className="inline-flex items-center">
      <span className="sr-only">Language</span>
      <select
        aria-label="Language"
        value={active}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
        className="rounded-md border border-white/15 bg-brand-900 px-2 py-1 text-xs text-white"
      >
        {languages.map((language) => (
          <option key={language.code} value={language.code}>
            {language.native}
          </option>
        ))}
      </select>
    </label>
  )
}

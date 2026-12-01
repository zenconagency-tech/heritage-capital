import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { currencyByCode, fallbackFxRates } from '../data/currencies'
import type { CurrencyCode } from '../data/currencies'
import { fetchFxRates } from '../services/marketData'
import { CurrencyContext } from './currencyStore'

const locales: Record<string, string> = {
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  pt: 'pt-BR',
  ar: 'ar-EG',
  zh: 'zh-CN',
  hi: 'hi-IN',
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [selected, setSelectedState] = useState<CurrencyCode>(() => {
    const stored = window.localStorage.getItem('heritage-currency') as CurrencyCode | null
    return stored && currencyByCode[stored] ? stored : 'USD'
  })
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(fallbackFxRates)
  const { i18n } = useTranslation()

  useEffect(() => {
    let active = true
    fetchFxRates().then((nextRates) => {
      if (active) setRates(nextRates)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    window.localStorage.setItem('heritage-currency', selected)
    document.documentElement.dataset.currency = selected
  }, [selected])

  const setSelected = useCallback((code: CurrencyCode) => {
    if (currencyByCode[code]) setSelectedState(code)
  }, [])

  const convertFromUsd = useCallback(
    (amountUsd: number, target: CurrencyCode = selected) => {
      const rate = rates[target] || fallbackFxRates[target]
      return amountUsd / rate
    },
    [rates, selected],
  )

  const convertToUsd = useCallback(
    (amount: number, source: CurrencyCode = selected) => {
      const rate = rates[source] || fallbackFxRates[source]
      return amount * rate
    },
    [rates, selected],
  )

  const format = useCallback(
    (amountUsd: number, target: CurrencyCode = selected) => {
      const converted = convertFromUsd(amountUsd, target)
      const currency = currencyByCode[target]
      const language = String(i18n.resolvedLanguage ?? i18n.language ?? 'en').split('-')[0]
      const locale = locales[language] ?? currency.locale

      if (target === 'BTC') return `₿${converted.toFixed(currency.decimals)}`

      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: target,
        minimumFractionDigits: currency.decimals,
        maximumFractionDigits: currency.decimals,
      }).format(converted)
    },
    [convertFromUsd, i18n.language, i18n.resolvedLanguage, selected],
  )

  const value = useMemo(
    () => ({ selected, setSelected, rates, convertFromUsd, convertToUsd, format }),
    [selected, setSelected, rates, convertFromUsd, convertToUsd, format],
  )

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

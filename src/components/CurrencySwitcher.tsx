import { useTranslation } from 'react-i18next'
import { currencies } from '../data/currencies'
import type { CurrencyCode } from '../data/currencies'
import { useCurrency } from '../context/currencyStore'

export function CurrencySwitcher() {
  const { selected, setSelected } = useCurrency()
  const { t } = useTranslation()

  return (
    <label className="inline-flex items-center">
      <span className="sr-only">{t('currency.switcher')}</span>
      <select
        aria-label={t('currency.switcher')}
        value={selected}
        onChange={(event) => setSelected(event.target.value as CurrencyCode)}
        className="rounded-md border border-white/15 bg-brand-900 px-2 py-1 text-xs text-white"
      >
        {currencies.map((currency) => (
          <option key={currency.code} value={currency.code}>
            {currency.code}
          </option>
        ))}
      </select>
    </label>
  )
}

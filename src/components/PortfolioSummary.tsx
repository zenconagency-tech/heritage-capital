import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCurrency } from '../context/currencyStore'
import { portfolioHoldings } from '../data/investments'
import type { AssetQuote } from '../data/investments'
import { fetchQuotes } from '../services/marketData'

export function PortfolioSummary() {
  const [quotes, setQuotes] = useState<AssetQuote[]>([])
  const { format } = useCurrency()
  const { t } = useTranslation()

  useEffect(() => {
    let active = true
    fetchQuotes().then((next) => {
      if (active) setQuotes(next)
    })
    return () => {
      active = false
    }
  }, [])

  const summary = useMemo(() => {
    const quoteBySymbol = new Map(quotes.map((quote) => [quote.symbol, quote.priceUsd]))
    const value = portfolioHoldings.reduce(
      (total, holding) => total + holding.units * (quoteBySymbol.get(holding.symbol) ?? 0),
      0,
    )
    const cost = portfolioHoldings.reduce((total, holding) => total + holding.costBasisUsd, 0)
    return { value, cost, gain: value - cost }
  }, [quotes])

  return (
    <div className="grid gap-5 sm:grid-cols-3">
      <div className="surface-card p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
          Market value
        </p>
        <p className="mt-3 font-display text-3xl font-semibold text-brand-950">
          {format(summary.value)}
        </p>
      </div>
      <div className="surface-card p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
          Cost basis
        </p>
        <p className="mt-3 font-display text-3xl font-semibold text-brand-950">
          {format(summary.cost)}
        </p>
      </div>
      <div className="rounded-3xl bg-brand-950 p-6 text-white shadow-soft">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-200">
          Unrealized change
        </p>
        <p className="mt-3 font-display text-3xl font-semibold">
          {format(summary.gain)}
        </p>
        <p className="mt-2 text-xs text-brand-100">{t('invest.portfolioDesc')}</p>
      </div>
    </div>
  )
}

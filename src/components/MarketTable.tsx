import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCurrency } from '../context/currencyStore'
import type { AssetQuote, InvestmentClassSlug } from '../data/investments'
import { fetchQuotes, hasLiveMarketData } from '../services/marketData'

export function MarketTable({ assetClass }: { assetClass?: InvestmentClassSlug }) {
  const [quotes, setQuotes] = useState<AssetQuote[]>([])
  const [loading, setLoading] = useState(true)
  const { format } = useCurrency()
  const { t } = useTranslation()

  const load = useCallback(() => {
    setLoading(true)
    return fetchQuotes(assetClass)
      .then(setQuotes)
      .finally(() => setLoading(false))
  }, [assetClass])

  useEffect(() => {
    let active = true
    fetchQuotes(assetClass).then((next) => {
      if (active) {
        setQuotes(next)
        setLoading(false)
      }
    })
    return () => {
      active = false
    }
  }, [assetClass])

  return (
    <div className="surface-card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-brand-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
              hasLiveMarketData ? 'bg-brand-50 text-brand-700' : 'bg-gold-50 text-gold-700'
            }`}
          >
            <span className={`size-2 rounded-full ${hasLiveMarketData ? 'bg-brand-500' : 'bg-gold-400'}`} />
            {hasLiveMarketData ? t('invest.live') : t('invest.sample')}
          </span>
          <p className="text-xs text-brand-500">
            {loading ? 'Loading…' : `${quotes.length} symbols`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-full border border-brand-200 px-4 py-2 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {t('actions.refresh')}
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
            <tr>
              <th scope="col" className="px-6 py-4">Symbol</th>
              <th scope="col" className="px-6 py-4">Name</th>
              <th scope="col" className="px-6 py-4">{t('invest.classLabel')}</th>
              <th scope="col" className="px-6 py-4">Price</th>
              <th scope="col" className="px-6 py-4">24h</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {quotes.map((quote) => (
              <tr key={quote.symbol} className="transition-colors hover:bg-sand-50">
                <th scope="row" className="px-6 py-4 font-semibold text-brand-950">
                  {quote.symbol}
                </th>
                <td className="px-6 py-4 text-brand-700">{quote.name}</td>
                <td className="px-6 py-4 capitalize text-brand-600">{quote.assetClass}</td>
                <td className="px-6 py-4 font-semibold text-brand-950">{format(quote.priceUsd)}</td>
                <td
                  className={`px-6 py-4 font-semibold ${
                    quote.changePercent >= 0 ? 'text-brand-600' : 'text-red-600'
                  }`}
                >
                  {quote.changePercent >= 0 ? '+' : ''}
                  {quote.changePercent.toFixed(2)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

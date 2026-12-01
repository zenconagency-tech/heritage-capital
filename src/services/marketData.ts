import { currencies, fallbackFxRates } from '../data/currencies'
import type { CurrencyCode } from '../data/currencies'
import { fallbackQuotes } from '../data/investments'
import type { AssetQuote, InvestmentClassSlug } from '../data/investments'

export const hasLiveMarketData = Boolean(import.meta.env.VITE_MARKET_DATA_ENDPOINT)
export const hasLiveFxRates = Boolean(import.meta.env.VITE_FX_RATE_ENDPOINT)

function authHeaders(token: string | undefined): HeadersInit {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function toNumber(value: unknown, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeQuote(value: unknown, index: number): AssetQuote | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  const fallback = fallbackQuotes[index % fallbackQuotes.length]
  const symbol = String(raw.symbol ?? fallback.symbol)
  const assetClass = String(raw.assetClass ?? raw.class ?? fallback.assetClass) as InvestmentClassSlug

  return {
    symbol,
    name: String(raw.name ?? symbol),
    priceUsd: toNumber(raw.priceUsd ?? raw.price ?? raw.last, fallback.priceUsd),
    changePercent: toNumber(raw.changePercent ?? raw.change, fallback.changePercent),
    assetClass,
  }
}

export async function fetchQuotes(assetClass?: InvestmentClassSlug): Promise<AssetQuote[]> {
  const endpoint = import.meta.env.VITE_MARKET_DATA_ENDPOINT
  const localQuotes = assetClass ? fallbackQuotes.filter((quote) => quote.assetClass === assetClass) : fallbackQuotes

  if (!endpoint) return localQuotes

  try {
    const url = new URL(endpoint, window.location.origin)
    if (assetClass) url.searchParams.set('class', assetClass)
    const response = await fetch(url, {
      headers: authHeaders(import.meta.env.VITE_MARKET_DATA_TOKEN),
    })
    if (!response.ok) throw new Error('Market data request failed')

    const payload = await response.json()
    const rows = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.quotes)
        ? payload.quotes
        : Array.isArray(payload?.data)
          ? payload.data
          : []

    if (rows.length === 0) throw new Error('Market data payload was empty')

    const quotes = rows
      .map((row: unknown, index: number) => normalizeQuote(row, index))
      .filter((quote: AssetQuote | null): quote is AssetQuote => quote !== null)
      .filter((quote: AssetQuote) => !assetClass || quote.assetClass === assetClass)

    return quotes.length > 0 ? quotes : localQuotes
  } catch {
    return localQuotes
  }
}

export async function fetchFxRates(): Promise<Record<CurrencyCode, number>> {
  const endpoint = import.meta.env.VITE_FX_RATE_ENDPOINT

  if (!endpoint) return fallbackFxRates

  try {
    const response = await fetch(endpoint, {
      headers: authHeaders(import.meta.env.VITE_FX_RATE_TOKEN),
    })
    if (!response.ok) throw new Error('FX rate request failed')

    const payload = await response.json()
    const source = payload?.rates ?? payload
    const rates = { ...fallbackFxRates }

    for (const currency of currencies) {
      const value = source?.[currency.code]
      if (value !== undefined && Number.isFinite(Number(value)) && Number(value) > 0) {
        rates[currency.code] = Number(value)
      }
    }

    return rates
  } catch {
    return fallbackFxRates
  }
}

import { createContext, useContext } from 'react'
import { currencies } from '../data/currencies'
import type { CurrencyCode } from '../data/currencies'

export type CurrencyContextValue = {
  selected: CurrencyCode
  setSelected: (code: CurrencyCode) => void
  rates: Record<CurrencyCode, number>
  convertFromUsd: (amountUsd: number, target?: CurrencyCode) => number
  convertToUsd: (amount: number, source?: CurrencyCode) => number
  format: (amountUsd: number, target?: CurrencyCode) => string
}

export const CurrencyContext = createContext<CurrencyContextValue | null>(null)

export function useCurrency() {
  const context = useContext(CurrencyContext)
  if (!context) throw new Error('useCurrency must be used inside CurrencyProvider')
  return context
}

export const currencyOptions = currencies

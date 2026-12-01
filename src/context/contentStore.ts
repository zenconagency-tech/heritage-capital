import { createContext, useContext } from 'react'
import type { ContactInfo, ProductItem, RateItem, RateRowItem, ServiceItem } from '../data/site'

export type ContentContextValue = {
  contactInfo: ContactInfo
  services: ServiceItem[]
  personalProducts: ProductItem[]
  businessProducts: ProductItem[]
  loanProducts: ProductItem[]
  wealthServices: ProductItem[]
  rates: RateItem[]
  rateRows: RateRowItem[]
  hydrated: boolean
  refresh: () => Promise<void>
}

export const ContentContext = createContext<ContentContextValue | null>(null)

export function useContent() {
  const context = useContext(ContentContext)
  if (!context) throw new Error('useContent must be used within ContentProvider')
  return context
}

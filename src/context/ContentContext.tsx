import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { resolveIcon } from '../data/icons'
import {
  businessProducts as defaultBusinessProducts,
  contactInfo as defaultContactInfo,
  loanProducts as defaultLoanProducts,
  personalProducts as defaultPersonalProducts,
  rates as defaultRates,
  rateRows as defaultRateRows,
  services as defaultServices,
  wealthServices as defaultWealthServices,
} from '../data/site'
import type { ContactInfo, ProductItem, RateItem, RateRowItem, ServiceItem } from '../data/site'
import { adminEnabled } from '../services/adminApi'
import { fetchContent } from '../services/contentApi'
import type { ContentPayload, ProductRecord } from '../services/contentApi'
import { ContentContext } from './contentStore'

function toService(product: ProductRecord): ServiceItem {
  return {
    title: product.title,
    description: product.description,
    icon: resolveIcon(product.icon),
    to: product.to || '/contact',
    cta: product.cta || 'Learn more',
  }
}

function toProduct(product: ProductRecord): ProductItem {
  return {
    title: product.title,
    description: product.description,
    icon: resolveIcon(product.icon),
    details: product.details ?? [],
    to: product.to || '/contact',
  }
}

function toRate(rate: { rate: string; label: string; product: string; type: string; note: string; featured: boolean }): RateItem {
  return {
    rate: rate.rate,
    label: rate.label,
    product: rate.product,
    type: rate.type,
    note: rate.note,
    featured: rate.featured,
  }
}

function toRateRow(row: { product: string; rate: string; term: string; type: string }): RateRowItem {
  return { product: row.product, rate: row.rate, term: row.term, type: row.type }
}

const legacyContactEmails = new Set([
  'hello@heritagecapital.example',
  'support@heritagecapital.example',
  'support@heritagecapital.com',
])

function toContactInfo(content: ContentPayload['content']): ContactInfo {
  if (!content) return defaultContactInfo
  const storedEmail = String(content.email ?? '').trim().toLowerCase()
  return {
    phone: content.phone || defaultContactInfo.phone,
    phoneHref: content.phoneHref || defaultContactInfo.phoneHref,
    email: !storedEmail || legacyContactEmails.has(storedEmail) ? defaultContactInfo.email : content.email,
    address: content.address || defaultContactInfo.address,
    hours: content.hours || defaultContactInfo.hours,
    routing: content.routing || defaultContactInfo.routing,
  }
}

function groupProducts(products: ProductRecord[]) {
  return {
    services: products.filter((p) => p.kind === 'services').map(toService),
    personal: products.filter((p) => p.kind === 'personal').map(toProduct),
    business: products.filter((p) => p.kind === 'business').map(toProduct),
    loan: products.filter((p) => p.kind === 'loan').map(toProduct),
    wealth: products.filter((p) => p.kind === 'wealth').map(toProduct),
  }
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<ContentPayload | null>(null)
  const [hydrated, setHydrated] = useState(!adminEnabled)
  useEffect(() => {
    if (!adminEnabled) return
    let active = true
    fetchContent().then((data) => {
      if (!active) return
      if (data) setPayload(data)
      setHydrated(true)
    })
    return () => {
      active = false
    }
  }, [])

  const refresh = useCallback(async () => {
    if (!adminEnabled) return
    const data = await fetchContent()
    if (data) setPayload(data)
    setHydrated(true)
  }, [])

  const value = useMemo(() => {
    const products = groupProducts(payload?.products ?? [])
    const hasProducts = payload !== null

    return {
      contactInfo: payload ? toContactInfo(payload.content) : defaultContactInfo,
      services: hasProducts ? products.services : defaultServices,
      personalProducts: hasProducts ? products.personal : defaultPersonalProducts,
      businessProducts: hasProducts ? products.business : defaultBusinessProducts,
      loanProducts: hasProducts ? products.loan : defaultLoanProducts,
      wealthServices: hasProducts ? products.wealth : defaultWealthServices,
      rates: payload?.rates ? payload.rates.map(toRate) : defaultRates,
      rateRows: payload?.rateRows ? payload.rateRows.map(toRateRow) : defaultRateRows,
      hydrated,
      refresh,
    }
  }, [payload, hydrated, refresh])

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>
}

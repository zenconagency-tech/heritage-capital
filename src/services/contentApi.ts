// Public content read. The site renders from static defaults immediately and
// hydrates from this endpoint when the backend is configured (live mode).

export type ContentRecord = {
  phone: string
  phoneHref: string
  email: string
  address: string
  hours: string
  routing: string
}

export type ProductRecord = {
  id: string
  kind: 'services' | 'personal' | 'business' | 'loan' | 'wealth'
  title: string
  description: string
  icon: string
  details: string[]
  to: string
  cta: string
  sortOrder: number
}

export type RateRecord = {
  id: string
  rate: string
  label: string
  product: string
  type: string
  note: string
  featured: boolean
  sortOrder: number
}

export type RateRowRecord = {
  id: string
  product: string
  rate: string
  term: string
  type: string
  sortOrder: number
}

export type ContentPayload = {
  content: ContentRecord | null
  products: ProductRecord[]
  rates: RateRecord[]
  rateRows: RateRowRecord[]
}

export async function fetchContent(): Promise<ContentPayload | null> {
  try {
    const response = await fetch('/api/content', { headers: { Accept: 'application/json' } })
    if (!response.ok) return null
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return null
    const data = (await response.json()) as ContentPayload
    if (!data || typeof data !== 'object') return null
    return data
  } catch {
    return null
  }
}

export type MemberInvestment = {
  id: string
  symbol: string
  name: string
  units: number
  costBasisUsd: number
}

// Fetch the holdings for a signed-in member. Returns an empty list when the
// backend is unavailable or the member has no investments yet.
export async function fetchMemberInvestments(email: string): Promise<MemberInvestment[]> {
  if (!email) return []
  try {
    const response = await fetch(`/api/members/investments?email=${encodeURIComponent(email)}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return []
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return []
    const data = (await response.json()) as { investments?: MemberInvestment[] }
    return Array.isArray(data.investments) ? data.investments : []
  } catch {
    return []
  }
}

export type MemberStatus = {
  irsHold: boolean
  suspended: boolean
  status: 'pending' | 'approved' | 'rejected'
  accountNumber: string | null
  routingNumber: string | null
}

export async function fetchMemberStatus(email: string): Promise<MemberStatus> {
  if (!email) {
    return { irsHold: false, suspended: false, status: 'pending', accountNumber: null, routingNumber: null }
  }
  try {
    const response = await fetch(`/api/members/status?email=${encodeURIComponent(email)}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) {
      return { irsHold: false, suspended: false, status: 'pending', accountNumber: null, routingNumber: null }
    }
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) {
      return { irsHold: false, suspended: false, status: 'pending', accountNumber: null, routingNumber: null }
    }
    const data = (await response.json()) as {
      irsHold?: boolean
      suspended?: boolean
      status?: 'pending' | 'approved' | 'rejected'
      accountNumber?: string | null
      routingNumber?: string | null
    }
    return {
      irsHold: Boolean(data.irsHold),
      suspended: Boolean(data.suspended),
      status: data.status ?? 'pending',
      accountNumber: data.accountNumber ?? null,
      routingNumber: data.routingNumber ?? null,
    }
  } catch {
    return { irsHold: false, suspended: false, status: 'pending', accountNumber: null, routingNumber: null }
  }
}

export type InvestmentPlan = {
  id: string
  name: string
  minAmount: number
  maxAmount: number | null
  dailyRoi: number
  durationDays: number
  features: string[]
}

export async function fetchInvestmentPlans(): Promise<InvestmentPlan[]> {
  try {
    const response = await fetch('/api/investment-plans', { headers: { Accept: 'application/json' } })
    if (!response.ok) return []
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return []
    const data = (await response.json()) as { plans?: InvestmentPlan[] }
    return Array.isArray(data.plans) ? data.plans : []
  } catch {
    return []
  }
}

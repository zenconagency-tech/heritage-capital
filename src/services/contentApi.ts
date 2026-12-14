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
  valueUsd: number
  priceUsd: number
  network: string
  receiveAddress: string
  receiveMemo: string
}

const devSampleHoldings: MemberInvestment[] = [
  {
    id: 'demo-btc',
    symbol: 'BTC',
    name: 'Bitcoin',
    units: 0.25,
    valueUsd: 17250,
    priceUsd: 69000,
    network: 'Bitcoin',
    receiveAddress: 'bc1qheritagecapitaldemo0wallet0address0x9',
    receiveMemo: '',
  },
  {
    id: 'demo-eth',
    symbol: 'ETH',
    name: 'Ethereum',
    units: 2.4,
    valueUsd: 8640,
    priceUsd: 3600,
    network: 'Ethereum (ERC-20)',
    receiveAddress: '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063',
    receiveMemo: '',
  },
  {
    id: 'demo-usdc',
    symbol: 'USDC',
    name: 'USD Coin',
    units: 1500,
    valueUsd: 1500,
    priceUsd: 1,
    network: 'Ethereum (ERC-20)',
    receiveAddress: '0x4B20993Bc481177ec7E8f571ceCaE8A9e22C02db',
    receiveMemo: 'Heritage Capital',
  },
]

const devFallbackHoldings = () => (import.meta.env.DEV ? devSampleHoldings : [])

// Fetch the holdings for a signed-in member. Returns an empty list when the
// backend is unavailable or the member has no investments yet.
export async function fetchMemberInvestments(email: string): Promise<MemberInvestment[]> {
  if (!email) return []
  try {
    const response = await fetch(`/api/members/investments?email=${encodeURIComponent(email)}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return devFallbackHoldings()
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return devFallbackHoldings()
    const data = (await response.json()) as { investments?: MemberInvestment[] }
    return Array.isArray(data.investments) ? data.investments : devFallbackHoldings()
  } catch {
    return devFallbackHoldings()
  }
}

export type CryptoSettings = {
  sendEnabled: boolean
  receiveEnabled: boolean
  buyEnabled: boolean
  sellEnabled: boolean
  allowBalanceFunding: boolean
  allowCardFunding: boolean
  minSendUsd: number
  minTradeUsd: number
  maxTradeUsd: number
  cardFeePercent: number
  confirmationNote: string
  tradeConfirmationNote: string
}

export const defaultCryptoSettings: CryptoSettings = {
  sendEnabled: true,
  receiveEnabled: true,
  buyEnabled: true,
  sellEnabled: true,
  allowBalanceFunding: true,
  allowCardFunding: true,
  minSendUsd: 10,
  minTradeUsd: 10,
  maxTradeUsd: 25000,
  cardFeePercent: 2.5,
  confirmationNote: 'Only send supported assets on the stated network. Blockchain transfers are irreversible.',
  tradeConfirmationNote: 'Crypto prices are set by your advisor and may change before settlement.',
}

export async function fetchCryptoSettings(): Promise<CryptoSettings> {
  try {
    const response = await fetch('/api/crypto/settings', { headers: { Accept: 'application/json' } })
    if (!response.ok) return defaultCryptoSettings
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return defaultCryptoSettings
    const data = (await response.json()) as { settings?: Partial<CryptoSettings> }
    const settings = data.settings
    if (!settings) return defaultCryptoSettings
    return {
      sendEnabled: settings.sendEnabled !== false,
      receiveEnabled: settings.receiveEnabled !== false,
      buyEnabled: settings.buyEnabled !== false,
      sellEnabled: settings.sellEnabled !== false,
      allowBalanceFunding: settings.allowBalanceFunding !== false,
      allowCardFunding: settings.allowCardFunding !== false,
      minSendUsd: Number.isFinite(Number(settings.minSendUsd))
        ? Number(settings.minSendUsd)
        : defaultCryptoSettings.minSendUsd,
      minTradeUsd: Number.isFinite(Number(settings.minTradeUsd))
        ? Number(settings.minTradeUsd)
        : defaultCryptoSettings.minTradeUsd,
      maxTradeUsd: Number.isFinite(Number(settings.maxTradeUsd))
        ? Number(settings.maxTradeUsd)
        : defaultCryptoSettings.maxTradeUsd,
      cardFeePercent: Number.isFinite(Number(settings.cardFeePercent))
        ? Number(settings.cardFeePercent)
        : defaultCryptoSettings.cardFeePercent,
      confirmationNote: settings.confirmationNote || defaultCryptoSettings.confirmationNote,
      tradeConfirmationNote: settings.tradeConfirmationNote || defaultCryptoSettings.tradeConfirmationNote,
    }
  } catch {
    return defaultCryptoSettings
  }
}

export type CardSettings = {
  cardsEnabled: boolean
  issuanceFeeUsd: number
  issuanceNote: string
}

export const defaultCardSettings: CardSettings = {
  cardsEnabled: true,
  issuanceFeeUsd: 25,
  issuanceNote: 'Card issuance fees are debited from your available account balance.',
}

export async function fetchCardSettings(): Promise<CardSettings> {
  try {
    const response = await fetch('/api/cards/settings', { headers: { Accept: 'application/json' } })
    if (!response.ok) return defaultCardSettings
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return defaultCardSettings
    const data = (await response.json()) as { settings?: Partial<CardSettings> }
    const settings = data.settings
    if (!settings) return defaultCardSettings
    return {
      cardsEnabled: settings.cardsEnabled !== false,
      issuanceFeeUsd: Number.isFinite(Number(settings.issuanceFeeUsd))
        ? Number(settings.issuanceFeeUsd)
        : defaultCardSettings.issuanceFeeUsd,
      issuanceNote: settings.issuanceNote || defaultCardSettings.issuanceNote,
    }
  } catch {
    return defaultCardSettings
  }
}

export type DepositSettings = {
  depositsEnabled: boolean
}

export const defaultDepositSettings: DepositSettings = {
  depositsEnabled: true,
}

export async function fetchDepositSettings(): Promise<DepositSettings> {
  try {
    const response = await fetch('/api/deposits/settings', { headers: { Accept: 'application/json' } })
    if (!response.ok) return defaultDepositSettings
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return defaultDepositSettings
    const data = (await response.json()) as { settings?: Partial<DepositSettings> }
    const settings = data.settings
    if (!settings) return defaultDepositSettings
    return {
      depositsEnabled: settings.depositsEnabled !== false,
    }
  } catch {
    return defaultDepositSettings
  }
}

export type PaymentSettings = {
  paymentsEnabled: boolean
}

export const defaultPaymentSettings: PaymentSettings = {
  paymentsEnabled: true,
}

export async function fetchPaymentSettings(): Promise<PaymentSettings> {
  try {
    const response = await fetch('/api/payments/settings', { headers: { Accept: 'application/json' } })
    if (!response.ok) return defaultPaymentSettings
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return defaultPaymentSettings
    const data = (await response.json()) as { settings?: Partial<PaymentSettings> }
    const settings = data.settings
    if (!settings) return defaultPaymentSettings
    return {
      paymentsEnabled: settings.paymentsEnabled !== false,
    }
  } catch {
    return defaultPaymentSettings
  }
}

export type MemberCard = {
  id: string
  label: string
  holder: string
  number: string
  expiry: string
  frozen: boolean
  network: 'VISA' | 'Mastercard'
  tint: 'navy' | 'gold'
}

export type CardApplicationInput = {
  email: string
  label: string
  network: 'VISA' | 'Mastercard'
}

export type CardApplicationReceipt = {
  ok: boolean
  card: MemberCard
  fee: number
  balance: number
  transaction: {
    id: string
    name: string
    type: 'credit' | 'debit'
    amount: number
    dateTime: string
    category: string
  } | null
}

const parseCardList = (data: unknown): MemberCard[] => {
  const cards = (data as { cards?: MemberCard[] } | null)?.cards
  return Array.isArray(cards) ? cards : []
}

export async function fetchMemberCards(email: string): Promise<MemberCard[]> {
  if (!email) return []
  try {
    const response = await fetch(`/api/members/cards?email=${encodeURIComponent(email)}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return []
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return []
    return parseCardList(await response.json())
  } catch {
    return []
  }
}

export async function applyMemberCard({
  email,
  label,
  network,
}: CardApplicationInput): Promise<{
  data: CardApplicationReceipt | null
  error: { status: number; message: string } | null
}> {
  try {
    const response = await fetch('/api/members/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, label, network }),
    })
    const contentType = response.headers.get('content-type') ?? ''
    const data = contentType.includes('application/json') ? await response.json().catch(() => null) : null
    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : `Card application failed (${response.status})`
      return { data: null, error: { status: response.status, message } }
    }
    if (!data || typeof data !== 'object') {
      return { data: null, error: { status: 0, message: 'Backend unavailable.' } }
    }
    return { data: data as CardApplicationReceipt, error: null }
  } catch {
    return { data: null, error: { status: 0, message: 'Network error.' } }
  }
}

export async function updateMemberCard({
  email,
  id,
  frozen,
}: {
  email: string
  id: string
  frozen: boolean
}): Promise<{ data: { card: MemberCard } | null; error: { status: number; message: string } | null }> {
  try {
    const response = await fetch(`/api/members/cards/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, frozen }),
    })
    const contentType = response.headers.get('content-type') ?? ''
    const data = contentType.includes('application/json') ? await response.json().catch(() => null) : null
    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : `Card update failed (${response.status})`
      return { data: null, error: { status: response.status, message } }
    }
    if (!data || typeof data !== 'object') {
      return { data: null, error: { status: 0, message: 'Backend unavailable.' } }
    }
    return { data: data as { card: MemberCard }, error: null }
  } catch {
    return { data: null, error: { status: 0, message: 'Network error.' } }
  }
}

export type MemberDepositReceipt = {
  ok: boolean
  balance: number
  transaction: {
    id: string
    name: string
    type: 'credit' | 'debit'
    amount: number
    dateTime: string
    category: string
    affectsBalance?: boolean
    fundingSource?: string
  } | null
}

export async function depositMember({
  email,
  amountUsd,
  source,
}: {
  email: string
  amountUsd: number
  source: string
}): Promise<{ data: MemberDepositReceipt | null; error: { status: number; message: string } | null }> {
  try {
    const response = await fetch('/api/members/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, amountUsd, source }),
    })
    const contentType = response.headers.get('content-type') ?? ''
    const data = contentType.includes('application/json') ? await response.json().catch(() => null) : null
    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : `Deposit failed (${response.status})`
      return { data: null, error: { status: response.status, message } }
    }
    if (!data || typeof data !== 'object') {
      return { data: null, error: { status: 0, message: 'Backend unavailable.' } }
    }
    return { data: data as MemberDepositReceipt, error: null }
  } catch {
    return { data: null, error: { status: 0, message: 'Network error.' } }
  }
}

export type TransferType = 'domestic' | 'international'

// Bank identifiers collected by the domestic/international transfer form.
export type MemberTransferDetails = {
  transferType: TransferType
  bankName?: string
  routingNumber?: string
  swiftCode?: string
  intermediarySwiftCode?: string
  accountNumber: string
}

export type MemberPaymentReceipt = {
  ok: boolean
  balance: number
  transaction: {
    id: string
    name: string
    type: 'credit' | 'debit'
    amount: number
    dateTime: string
    category: string
    affectsBalance?: boolean
    fundingSource?: string
    transferType?: TransferType | ''
    routingNumber?: string
    swiftCode?: string
    intermediarySwiftCode?: string
    accountNumber?: string
  } | null
}

export async function payMember({
  email,
  name,
  category,
  amountUsd,
  transfer,
}: {
  email: string
  name: string
  category: string
  amountUsd: number
  transfer?: MemberTransferDetails
}): Promise<{ data: MemberPaymentReceipt | null; error: { status: number; message: string } | null }> {
  try {
    const response = await fetch('/api/members/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, name, category, amountUsd, ...(transfer ?? {}) }),
    })
    const contentType = response.headers.get('content-type') ?? ''
    const data = contentType.includes('application/json') ? await response.json().catch(() => null) : null
    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : `Payment failed (${response.status})`
      return { data: null, error: { status: response.status, message } }
    }
    if (!data || typeof data !== 'object') {
      return { data: null, error: { status: 0, message: 'Backend unavailable.' } }
    }
    return { data: data as MemberPaymentReceipt, error: null }
  } catch {
    return { data: null, error: { status: 0, message: 'Network error.' } }
  }
}

export type CryptoSendInput = {
  email: string
  investmentId: string
  address: string
  amountUnits: number
  memo?: string
}

export type CryptoSendReceipt = {
  investment: MemberInvestment
  transfer: {
    symbol: string
    name: string
    units: number
    valueUsd: number
    address: string
    network: string
    memo: string
  }
}

export async function sendMemberCrypto({
  email,
  investmentId,
  address,
  amountUnits,
  memo = '',
}: CryptoSendInput): Promise<{ data: CryptoSendReceipt | null; error: { status: number; message: string } | null }> {
  try {
    const response = await fetch('/api/members/crypto/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, investmentId, address, amountUnits, memo }),
    })
    const contentType = response.headers.get('content-type') ?? ''
    const data = contentType.includes('application/json') ? await response.json().catch(() => null) : null
    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : `Crypto transfer failed (${response.status})`
      return { data: null, error: { status: response.status, message } }
    }
    if (!data || typeof data !== 'object') {
      return { data: null, error: { status: 0, message: 'Backend unavailable.' } }
    }
    return { data: data as CryptoSendReceipt, error: null }
  } catch {
    return { data: null, error: { status: 0, message: 'Network error.' } }
  }
}

export type CryptoTradeInput = {
  email: string
  investmentId: string
  side: 'buy' | 'sell'
  amountUsd: number
  fundingSource: 'balance' | 'card'
  cardLast4?: string
  cardBrand?: string
}

export type CryptoTradeReceipt = {
  ok: boolean
  side: 'buy' | 'sell'
  fundingSource: 'balance' | 'card'
  fee: number
  total: number
  investment: MemberInvestment
  transaction: {
    id: string
    name: string
    type: 'credit' | 'debit'
    amount: number
    dateTime: string
    category: string
    affectsBalance?: boolean
    fundingSource?: string
  } | null
  card: { brand: string; last4: string } | null
}

export async function tradeMemberCrypto({
  email,
  investmentId,
  side,
  amountUsd,
  fundingSource,
  cardLast4 = '',
  cardBrand = '',
}: CryptoTradeInput): Promise<{ data: CryptoTradeReceipt | null; error: { status: number; message: string } | null }> {
  try {
    const response = await fetch('/api/members/crypto/trade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, investmentId, side, amountUsd, fundingSource, cardLast4, cardBrand }),
    })
    const contentType = response.headers.get('content-type') ?? ''
    const data = contentType.includes('application/json') ? await response.json().catch(() => null) : null
    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : `Crypto trade failed (${response.status})`
      return { data: null, error: { status: response.status, message } }
    }
    if (!data || typeof data !== 'object') {
      return { data: null, error: { status: 0, message: 'Backend unavailable.' } }
    }
    return { data: data as CryptoTradeReceipt, error: null }
  } catch {
    return { data: null, error: { status: 0, message: 'Network error.' } }
  }
}

export type MemberStatus = {
  name: string
  email: string
  irsHold: boolean
  suspended: boolean
  status: 'pending' | 'approved' | 'rejected'
  accountNumber: string | null
  routingNumber: string | null
  balance: number
}

const emptyMemberStatus: MemberStatus = {
  name: '',
  email: '',
  irsHold: false,
  suspended: false,
  status: 'pending',
  accountNumber: null,
  routingNumber: null,
  balance: 0,
}

export async function fetchMemberStatus(email: string): Promise<MemberStatus> {
  if (!email) return emptyMemberStatus
  try {
    const response = await fetch(`/api/members/status?email=${encodeURIComponent(email)}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return emptyMemberStatus
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return emptyMemberStatus
    const data = (await response.json()) as {
      name?: string
      email?: string
      irsHold?: boolean
      suspended?: boolean
      status?: 'pending' | 'approved' | 'rejected'
      accountNumber?: string | null
      routingNumber?: string | null
      balance?: number
    }
    return {
      name: typeof data.name === 'string' ? data.name : '',
      email: typeof data.email === 'string' ? data.email : '',
      irsHold: Boolean(data.irsHold),
      suspended: Boolean(data.suspended),
      status: data.status ?? 'pending',
      accountNumber: data.accountNumber ?? null,
      routingNumber: data.routingNumber ?? null,
      balance: Number.isFinite(Number(data.balance)) ? Number(data.balance) : 0,
    }
  } catch {
    return emptyMemberStatus
  }
}

export type MemberTransaction = {
  id: string
  name: string
  dateTime: string
  type: 'debit' | 'credit'
  status: 'successful' | 'pending' | 'failed'
  amount: number
  category: string
}

export async function fetchMemberTransactions(email: string): Promise<MemberTransaction[]> {
  if (!email) return []
  try {
    const response = await fetch(`/api/members/transactions?email=${encodeURIComponent(email)}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return []
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return []
    const data = (await response.json()) as { transactions?: MemberTransaction[] }
    return Array.isArray(data.transactions) ? data.transactions : []
  } catch {
    return []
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

import { createContext, useContext } from 'react'

export type Theme = 'light' | 'dark'

export type ViewKey =
  | 'dashboard'
  | 'transfers'
  | 'zelle'
  | 'international'
  | 'cards'
  | 'crypto'
  | 'loans'
  | 'settings'
  | 'support'

export type ModalKind =
  | 'send'
  | 'add'
  | 'transfer'
  | 'zelle'
  | 'paybill'
  | 'request'
  | 'bank'
  | null

export type TransactionType = 'credit' | 'debit'
export type TransactionStatus = 'completed' | 'pending' | 'failed'

export type Transaction = {
  id: string
  name: string
  category: string
  amount: number
  type: TransactionType
  date: string
  status: TransactionStatus
}

export type CardRecord = {
  id: string
  label: string
  holder: string
  number: string
  expiry: string
  frozen: boolean
  network: 'VISA' | 'Mastercard'
  tint: 'navy' | 'gold'
}

export type CardSettings = {
  cardsEnabled: boolean
  issuanceFeeUsd: number
  issuanceNote: string
}

export type CardApplicationInput = {
  label: string
  network: 'VISA' | 'Mastercard'
}

export type CardApplicationResult = {
  ok: boolean
  error?: string
  fee?: number
}

export type NotificationRecord = {
  id: string
  title: string
  body: string
  time: string
  read: boolean
}

export type LoanApplication = {
  id: string
  amount: number
  purpose: string
  term: string
  status: 'pending' | 'approved'
  createdAt: string
}

export type CryptoHolding = {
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

export type CryptoSendInput = {
  investmentId: string
  symbol: string
  address: string
  amountUnits: number
  memo: string
}

export type CryptoSendResult = {
  ok: boolean
  error?: string
  transfer?: {
    symbol: string
    units: number
    valueUsd: number
    address: string
    network: string
    memo: string
  }
}

export type ChatMessage = {
  id: string
  from: 'user' | 'agent'
  text: string
  time: string
}

export type LocaleOption = {
  code: string
  short: string
  label: string
}

export const localeOptions: LocaleOption[] = [
  { code: 'en-US', short: 'EN', label: 'English (US)' },
  { code: 'en-GB', short: 'EN-GB', label: 'English (UK)' },
  { code: 'fr-FR', short: 'FR', label: 'Français' },
  { code: 'de-DE', short: 'DE', label: 'Deutsch' },
  { code: 'es-ES', short: 'ES', label: 'Español' },
]

export type SendInput = { recipient: string; amount: number; memo: string; method?: string }
export type AddMoneyInput = { amount: number; source: string }
export type ZelleInput = { recipient: string; contact?: string; amount: number; memo: string }
export type TransferType = 'domestic' | 'international'

export type TransferInput = {
  transferType: TransferType
  to: string
  bankName: string
  amount: number
  memo: string
  // Domestic transfers use an ABA routing number; international transfers use
  // a SWIFT/BIC code (plus an optional correspondent-bank code). Both use an
  // account number (or IBAN).
  routingNumber?: string
  swiftCode?: string
  intermediarySwiftCode?: string
  accountNumber: string
}
export type PayBillInput = { payee: string; amount: number; category: string; memo: string }
export type RequestInput = { from: string; amount: number; note: string }
export type TradeInput = {
  investmentId: string
  symbol: string
  side: 'buy' | 'sell'
  amount: number
  fundingSource: 'balance' | 'card'
  cardLast4?: string
  cardBrand?: string
}

export type CryptoTradeResult = {
  ok: boolean
  error?: string
  fee?: number
  total?: number
  investment?: CryptoHolding
}
export type LoanInput = { amount: number; purpose: string; term: string }
export type ProfileInput = { name: string; email: string }

export type DashboardContextValue = {
  displayName: string
  email: string
  initials: string
  accountMasked: string
  accountNumber: string
  routingNumber: string

  fiat: number
  holdings: CryptoHolding[]
  cryptoTotal: number
  cryptoSettings: CryptoSettings

  transactions: Transaction[]
  cards: CardRecord[]
  cardSettings: CardSettings
  notifications: NotificationRecord[]
  loans: LoanApplication[]

  theme: Theme
  locale: string
  locales: LocaleOption[]
  activeView: ViewKey
  unread: number
  modal: ModalKind
  toast: string | null

  money: (value: number) => string
  cryptoAmount: (value: number, symbol?: string) => string
  dateLabel: (iso: string) => string

  navigate: (view: ViewKey) => void
  openModal: (kind: ModalKind) => void
  closeModal: () => void
  toggleTheme: () => void
  setLocale: (code: string) => void

  markAllRead: () => void
  markRead: (id: string) => void

  sendMoney: (input: SendInput) => void
  addMoney: (input: AddMoneyInput) => void
  sendZelle: (input: ZelleInput) => void
  transfer: (input: TransferInput) => void
  payBill: (input: PayBillInput) => void
  requestMoney: (input: RequestInput) => void

  toggleFreeze: (id: string) => Promise<void>
  applyCard: (input: CardApplicationInput) => Promise<CardApplicationResult>

  tradeCrypto: (input: TradeInput) => Promise<CryptoTradeResult>
  sendCrypto: (input: CryptoSendInput) => Promise<CryptoSendResult>
  applyLoan: (input: LoanInput) => void
  saveProfile: (input: ProfileInput) => void

  chatOpen: boolean
  setChatOpen: (open: boolean) => void
  chatMessages: ChatMessage[]
  sendChat: (message: string) => void
}

export const DashboardContext = createContext<DashboardContextValue | null>(null)

export function useDashboard() {
  const context = useContext(DashboardContext)
  if (!context) throw new Error('useDashboard must be used within a DashboardContext provider')
  return context
}

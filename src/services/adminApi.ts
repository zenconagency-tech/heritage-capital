import type { ContentRecord, ProductRecord, RateRecord, RateRowRecord } from './contentApi'

export const adminEnabled = (import.meta.env.VITE_ENABLE_ADMIN as string | undefined) === 'true'

export type AdminSession = { email: string; isAdmin: boolean }

export type MemberStatus = 'pending' | 'approved' | 'rejected'

export type AccountType = 'personal' | 'business' | 'loans' | 'wealth' | 'investment'

export type MemberRecord = {
  id: string
  email: string
  name: string
  phone: string
  address: string
  idDocumentName: string
  idDocumentData: string
  proofOfAddressName: string
  proofOfAddressData: string
  status: MemberStatus
  suspended: boolean
  irsHold: boolean
  accountType: AccountType
  accountNumber: string | null
  routingNumber: string | null
  signedInAt: string
  createdAt: string
}

export type InvestmentRecord = {
  id: string
  memberEmail: string
  symbol: string
  name: string
  units: number
  valueUsd: number
  priceUsd: number
  network: string
  receiveAddress: string
  receiveMemo: string
  createdAt: string
}

export type CryptoSettingsRecord = {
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

export type TransactionRecord = {
  id: string
  memberEmail: string
  name: string
  dateTime: string
  type: 'debit' | 'credit'
  status: 'successful' | 'pending' | 'failed'
  amount: number
  category: string
  affectsBalance: boolean
  fundingSource: string
  transferType: '' | 'domestic' | 'international'
  bankName: string
  routingNumber: string
  swiftCode: string
  intermediarySwiftCode: string
  accountNumber: string
  createdAt: string
}

export type CardSettingsRecord = {
  cardsEnabled: boolean
  issuanceFeeUsd: number
  issuanceNote: string
}

export type AdminCardRecord = {
  id: string
  memberEmail: string
  label: string
  holder: string
  number: string
  expiry: string
  frozen: boolean
  network: 'VISA' | 'Mastercard'
  tint: 'navy' | 'gold'
  createdAt: string
  updatedAt: string
}

type ApiError = { status: number; message: string }

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<{ data: T | null; error: ApiError | null }> {
  try {
    const response = await fetch(path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      ...options,
    })

    let data: unknown = null
    const contentType = response.headers.get('content-type') ?? ''
    if (contentType.includes('application/json')) {
      data = await response.json().catch(() => null)
    }

    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : `Request failed (${response.status})`
      return { data: null, error: { status: response.status, message } }
    }

    return { data: data as T, error: null }
  } catch {
    return { data: null, error: { status: 0, message: 'Network error.' } }
  }
}

// --- Auth -------------------------------------------------------------------
export async function adminLogin(email: string, password: string) {
  return request<AdminSession>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export async function adminLogout() {
  return request<{ ok: boolean }>('/api/admin/logout', { method: 'POST' })
}

export async function fetchAdminSession() {
  return request<AdminSession>('/api/admin/session')
}

// --- Content ----------------------------------------------------------------
export async function updateAdminContent(content: Omit<ContentRecord, 'id'>) {
  return request<ContentRecord>('/api/admin/content', {
    method: 'PUT',
    body: JSON.stringify(content),
  })
}

// --- Products ---------------------------------------------------------------
export async function listProducts() {
  return request<ProductRecord[]>('/api/admin/products')
}

export async function createProduct(payload: Omit<ProductRecord, 'id'>) {
  return request<ProductRecord>('/api/admin/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateProduct(id: string, payload: Partial<ProductRecord>) {
  return request<ProductRecord>(`/api/admin/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteProduct(id: string) {
  return request<{ success: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' })
}

// --- Rates ------------------------------------------------------------------
export async function listRates() {
  return request<RateRecord[]>('/api/admin/rates')
}

export async function createRate(payload: Omit<RateRecord, 'id'>) {
  return request<RateRecord>('/api/admin/rates', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateRate(id: string, payload: Partial<RateRecord>) {
  return request<RateRecord>(`/api/admin/rates/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteRate(id: string) {
  return request<{ success: boolean }>(`/api/admin/rates/${id}`, { method: 'DELETE' })
}

// --- Rate rows --------------------------------------------------------------
export async function listRateRows() {
  return request<RateRowRecord[]>('/api/admin/rate-rows')
}

export async function createRateRow(payload: Omit<RateRowRecord, 'id'>) {
  return request<RateRowRecord>('/api/admin/rate-rows', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateRateRow(id: string, payload: Partial<RateRowRecord>) {
  return request<RateRowRecord>(`/api/admin/rate-rows/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteRateRow(id: string) {
  return request<{ success: boolean }>(`/api/admin/rate-rows/${id}`, { method: 'DELETE' })
}

// --- Members ----------------------------------------------------------------
export async function listMembers() {
  return request<MemberRecord[]>('/api/admin/members')
}

export async function createMember(payload: Partial<Omit<MemberRecord, 'id'>> & { email: string; name: string }) {
  return request<MemberRecord>('/api/admin/members', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateMember(id: string, payload: Partial<Omit<MemberRecord, 'id'>>) {
  return request<MemberRecord>(`/api/admin/members/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteMember(id: string) {
  return request<{ success: boolean }>(`/api/admin/members/${id}`, { method: 'DELETE' })
}

// --- Investments ------------------------------------------------------------
export async function listInvestments() {
  return request<InvestmentRecord[]>('/api/admin/investments')
}

export async function createInvestment(payload: Omit<InvestmentRecord, 'id' | 'createdAt'>) {
  return request<InvestmentRecord>('/api/admin/investments', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateInvestment(id: string, payload: Partial<Omit<InvestmentRecord, 'id' | 'createdAt'>>) {
  return request<InvestmentRecord>(`/api/admin/investments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteInvestment(id: string) {
  return request<{ success: boolean }>(`/api/admin/investments/${id}`, { method: 'DELETE' })
}

// --- Crypto settings --------------------------------------------------------
export async function fetchAdminCryptoSettings() {
  return request<{ settings: CryptoSettingsRecord }>('/api/admin/crypto-settings')
}

export async function updateAdminCryptoSettings(payload: CryptoSettingsRecord) {
  return request<{ settings: CryptoSettingsRecord }>('/api/admin/crypto-settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

// --- Cards ------------------------------------------------------------------
export async function fetchAdminCardSettings() {
  return request<{ settings: CardSettingsRecord }>('/api/admin/card-settings')
}

export async function updateAdminCardSettings(payload: CardSettingsRecord) {
  return request<{ settings: CardSettingsRecord }>('/api/admin/card-settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

// --- Deposit settings -------------------------------------------------------
export type DepositSettingsRecord = {
  depositsEnabled: boolean
}

export async function fetchAdminDepositSettings() {
  return request<{ settings: DepositSettingsRecord }>('/api/admin/deposit-settings')
}

export async function updateAdminDepositSettings(payload: DepositSettingsRecord) {
  return request<{ settings: DepositSettingsRecord }>('/api/admin/deposit-settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

// --- Payment settings -------------------------------------------------------
export type PaymentSettingsRecord = {
  paymentsEnabled: boolean
}

export async function fetchAdminPaymentSettings() {
  return request<{ settings: PaymentSettingsRecord }>('/api/admin/payment-settings')
}

export async function updateAdminPaymentSettings(payload: PaymentSettingsRecord) {
  return request<{ settings: PaymentSettingsRecord }>('/api/admin/payment-settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function listCards() {
  return request<AdminCardRecord[]>('/api/admin/cards')
}

export async function createCard(payload: Omit<AdminCardRecord, 'id' | 'createdAt' | 'updatedAt'>) {
  return request<AdminCardRecord>('/api/admin/cards', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateCard(
  id: string,
  payload: Partial<Omit<AdminCardRecord, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  return request<AdminCardRecord>(`/api/admin/cards/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteCard(id: string) {
  return request<{ success: boolean }>(`/api/admin/cards/${id}`, { method: 'DELETE' })
}

// --- Transactions -----------------------------------------------------------
export async function listTransactions() {
  return request<TransactionRecord[]>('/api/admin/transactions')
}

export async function createTransaction(payload: Omit<TransactionRecord, 'id' | 'createdAt'>) {
  return request<TransactionRecord>('/api/admin/transactions', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateTransaction(id: string, payload: Partial<Omit<TransactionRecord, 'id' | 'createdAt'>>) {
  return request<TransactionRecord>(`/api/admin/transactions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteTransaction(id: string) {
  return request<{ success: boolean }>(`/api/admin/transactions/${id}`, { method: 'DELETE' })
}

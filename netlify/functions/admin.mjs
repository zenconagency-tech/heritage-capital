// Heritage Capital — admin & content API (Netlify Function)
//
// Mirrors the auth/authorization model from the Vault Bank backend:
//   * hard-coded admin credentials (set via env) with a signed cookie session
//   * a `requireAdmin` gate in front of every write/management route
//   * Supabase as the persistence layer, accessed server-side with the
//     service key (never exposed to the browser)
//
// Routing is handled in `netlify.toml`: `/api/admin/*`, `/api/content`, and
// `/api/members/*` are rewritten to this function, so `request.url` always
// contains a `/.netlify/functions/admin/...` segment we can parse.

import { createClient } from '@supabase/supabase-js'
import crypto from 'node:crypto'
import { notifyTransactionSettled, normalizeTransaction } from '../../server/transactionAlerts.mjs'

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Credentials': 'true',
}

const json = (status, body, extraHeaders = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extraHeaders } })

const COOKIE_NAME = 'hc_admin_session'
const SESSION_MAX_AGE = 60 * 60 * 8 // 8 hours, like Vault Bank's session window

async function resolveAlertMember(email) {
  const normalized = String(email ?? '').trim().toLowerCase()
  if (!normalized || !supabase) return { email: normalized, name: '', phone: '' }
  const { data } = await supabase
    .from('members')
    .select('name, email, phone')
    .eq('email', normalized)
    .maybeSingle()
  return { email: normalized, name: data?.name ?? '', phone: data?.phone ?? '' }
}

const brandForEnv = () => ({
  name: process.env.BRAND_NAME || 'Heritage Capital',
  supportEmail: process.env.ALERT_SUPPORT_EMAIL || process.env.CONTACT_TO_EMAIL || 'support@heritagecapital.live',
  appUrl: process.env.APP_BASE_URL || process.env.URL || 'https://heritage-capital.zencon-agency.workers.dev',
})

async function maybeNotifySettlement(transaction, { previousStatus = null, action = 'create' } = {}) {
  if (!transaction) return
  const email = transaction.memberEmail ?? transaction.member_email
  const member = await resolveAlertMember(email)
  const result = notifyTransactionSettled({
    env: process.env,
    waitUntil: undefined,
    transaction: normalizeTransaction(transaction),
    member,
    brand: brandForEnv(),
    previousStatus,
    action,
  })
  // Netlify functions end after the response; await best-effort dispatch when not queued.
  if (result && result.promise) await result.promise
}

// --- Environment / Supabase -------------------------------------------------
const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY
const adminEmail = process.env.ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD
const sessionSecret = process.env.SESSION_SECRET

let supabase = null
if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

// --- Signed-cookie session helpers -----------------------------------------
function sign(value) {
  return crypto.createHmac('sha256', sessionSecret).update(value).digest('base64url')
}

function encodeToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${sign(body)}`
}

function decodeToken(token) {
  if (!token || !sessionSecret) return null
  const [body, signature] = String(token).split('.')
  if (!body || !signature) return null
  const expected = sign(body)
  if (signature.length !== expected.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    if (!payload || typeof payload.email !== 'string') return null
    if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

function parseCookies(request) {
  const header = request.headers.get('cookie') ?? ''
  const cookies = {}
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index === -1) continue
    cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim())
  }
  return cookies
}

function getSession(request) {
  const cookies = parseCookies(request)
  const payload = decodeToken(cookies[COOKIE_NAME])
  if (!payload) return null
  return { email: payload.email, isAdmin: true }
}

function requireAdmin(request) {
  const session = getSession(request)
  if (!session) return { ok: false, error: 'Unauthorized', status: 401 }
  return { ok: true, session }
}

function isHttps(request) {
  const proto = request.headers.get('x-forwarded-proto') ?? ''
  return proto === 'https' || new URL(request.url).protocol === 'https:'
}

function sessionCookie(token, request) {
  const secure = isHttps(request) ? '; Secure' : ''
  return `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}${secure}`
}

function clearCookie() {
  return `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`
}

// --- Password hashing (PBKDF2 via Web Crypto, works in Node 20) -------------
const PBKDF2_ITERATIONS = 100000
const ACCOUNT_TYPES = ['personal', 'business', 'loans', 'wealth', 'investment']

function randomHex(bytes = 16) {
  const arr = new Uint8Array(bytes)
  globalThis.crypto.getRandomValues(arr)
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function hashPassword(password, salt) {
  const encoder = new TextEncoder()
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: encoder.encode(salt), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    256,
  )
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function verifyPassword(password, stored) {
  const [salt, hash] = String(stored ?? '').split(':')
  if (!salt || !hash) return false
  const computed = await hashPassword(password, salt)
  return computed === hash
}

const accountType = (value) => (ACCOUNT_TYPES.includes(value) ? value : 'personal')

// --- Routing ----------------------------------------------------------------
const FUNCTION_PREFIX = '/.netlify/functions/admin'

function getRoute(request) {
  let pathname = new URL(request.url).pathname
  if (pathname.includes(FUNCTION_PREFIX)) {
    pathname = pathname.slice(pathname.indexOf(FUNCTION_PREFIX) + FUNCTION_PREFIX.length)
  } else if (pathname.startsWith('/api/')) {
    pathname = pathname.slice('/api/'.length)
  }
  pathname = pathname.replace(/^\/+/, '').replace(/\/+$/, '')
  // If the original /api/admin/... path was preserved rather than rewritten,
  // drop the leading `admin/` segment so sub-routes match.
  if (pathname.startsWith('admin/')) pathname = pathname.slice('admin/'.length)
  return pathname
}

function requireBackend() {
  if (supabase) return null
  return json(503, { error: 'Backend not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY.' })
}

async function readJson(request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

// --- Response shape helpers -------------------------------------------------
function contentRow(row) {
  return {
    phone: row.phone,
    phoneHref: row.phone_href,
    email: row.email,
    address: row.address,
    hours: row.hours,
    routing: row.routing,
  }
}

function productRow(row) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    icon: row.icon,
    details: Array.isArray(row.details) ? row.details : [],
    to: row.to_path,
    cta: row.cta ?? '',
    sortOrder: row.sort_order,
  }
}

function rateRow(row) {
  return {
    id: row.id,
    rate: row.rate,
    label: row.label,
    product: row.product,
    type: row.type,
    note: row.note ?? '',
    featured: Boolean(row.featured),
    sortOrder: row.sort_order,
  }
}

function rateTableRow(row) {
  return {
    id: row.id,
    product: row.product,
    rate: row.rate,
    term: row.term,
    type: row.type,
    sortOrder: row.sort_order,
  }
}

function memberRow(row) {
  return {
    id: row.id,
    email: row.email,
    name: row.name ?? '',
    phone: row.phone ?? '',
    address: row.address ?? '',
    idDocumentName: row.id_document_name ?? '',
    idDocumentData: row.id_document_data ?? '',
    proofOfAddressName: row.proof_of_address_name ?? '',
    proofOfAddressData: row.proof_of_address_data ?? '',
    status: row.status ?? 'pending',
    suspended: Boolean(row.suspended),
    irsHold: Boolean(row.irs_hold),
    accountType: row.account_type ?? 'personal',
    accountNumber: row.account_number ?? null,
    routingNumber: row.routing_number ?? null,
    signedInAt: row.signed_in_at,
    createdAt: row.created_at,
  }
}

function investmentRow(row) {
  return {
    id: row.id,
    memberEmail: row.member_email,
    symbol: row.symbol,
    name: row.name ?? '',
    units: Number(row.units ?? 0),
    valueUsd: Number(row.cost_basis_usd ?? 0),
    priceUsd: Number(row.price_usd ?? 0),
    network: row.network ?? '',
    receiveAddress: row.receive_address ?? '',
    receiveMemo: row.receive_memo ?? '',
    createdAt: row.created_at,
  }
}

function cryptoSettingsRow(row) {
  return {
    sendEnabled: row.send_enabled !== false,
    receiveEnabled: row.receive_enabled !== false,
    buyEnabled: row.buy_enabled !== false,
    sellEnabled: row.sell_enabled !== false,
    allowBalanceFunding: row.allow_balance_funding !== false,
    allowCardFunding: row.allow_card_funding !== false,
    minSendUsd: Number(row.min_send_usd ?? 10),
    minTradeUsd: Number(row.min_trade_usd ?? 10),
    maxTradeUsd: Number(row.max_trade_usd ?? 25000),
    cardFeePercent: Number(row.card_fee_percent ?? 2.5),
    confirmationNote: row.confirmation_note ?? defaultCryptoSettings.confirmationNote,
    tradeConfirmationNote: row.trade_confirmation_note ?? defaultCryptoSettings.tradeConfirmationNote,
  }
}

const defaultCryptoSettings = {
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

function cardRow(row) {
  return {
    id: row.id,
    memberEmail: row.member_email,
    label: row.label ?? 'Virtual card',
    holder: row.holder ?? '',
    number: row.number,
    expiry: row.expiry,
    frozen: Boolean(row.frozen),
    network: row.network === 'Mastercard' ? 'Mastercard' : 'VISA',
    tint: row.tint === 'gold' ? 'gold' : 'navy',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function cardSettingsRow(row) {
  return {
    cardsEnabled: row.cards_enabled !== false,
    issuanceFeeUsd: Number(row.issuance_fee_usd ?? 25),
    issuanceNote: row.issuance_note ?? defaultCardSettings.issuanceNote,
  }
}

const defaultCardSettings = {
  cardsEnabled: true,
  issuanceFeeUsd: 25,
  issuanceNote: 'Card issuance fees are debited from your available account balance.',
}

function transactionRow(row) {
  return {
    id: row.id,
    memberEmail: row.member_email,
    name: row.name,
    dateTime: row.datetime,
    type: row.type,
    status: row.status,
    amount: Number(row.amount ?? 0),
    category: row.category ?? '',
    affectsBalance: row.affects_balance !== false,
    fundingSource: row.funding_source ?? '',
    transferType: row.transfer_type ?? '',
    bankName: row.bank_name ?? '',
    routingNumber: row.routing_number ?? '',
    swiftCode: row.swift_code ?? '',
    intermediarySwiftCode: row.intermediary_swift_code ?? '',
    accountNumber: row.account_number ?? '',
    createdAt: row.created_at,
  }
}

function planRow(row) {
  return {
    id: row.id,
    name: row.name,
    minAmount: Number(row.min_amount ?? 0),
    maxAmount: row.max_amount !== null && row.max_amount !== undefined ? Number(row.max_amount) : null,
    dailyRoi: Number(row.daily_roi ?? 0),
    durationDays: row.duration_days,
    features: Array.isArray(row.features) ? row.features.map(String) : [],
  }
}

// --- Public content ---------------------------------------------------------
async function fetchPublicContent() {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }

  const [content, products, rates, rateRows] = await Promise.all([
    supabase.from('site_content').select('*').eq('id', 1).maybeSingle(),
    supabase.from('products').select('*').order('kind', { ascending: true }).order('sort_order', { ascending: true }),
    supabase.from('rates').select('*').order('sort_order', { ascending: true }),
    supabase.from('rate_rows').select('*').order('sort_order', { ascending: true }),
  ])

  if (content.error) return { error: json(500, { error: 'Failed to load site content.' }) }

  return {
    response: json(200, {
      content: content.data ? contentRow(content.data) : null,
      products: (products.data ?? []).map(productRow),
      rates: (rates.data ?? []).map(rateRow),
      rateRows: (rateRows.data ?? []).map(rateTableRow),
    }),
  }
}

// --- Members tracking (public) ---------------------------------------------
async function trackMember(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }

  const email = String(body?.email ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: json(400, { error: 'Invalid email.' }) }
  }

  const { data: existing } = await supabase.from('members').select('id').eq('email', email).maybeSingle()
  if (existing) {
    await supabase.from('members').update({ signed_in_at: new Date().toISOString() }).eq('id', existing.id)
  } else {
    await supabase.from('members').insert({
      email,
      name: '',
      status: 'pending',
      account_number: generateAccountNumber(),
      routing_number: generateRoutingNumber(),
      signed_in_at: new Date().toISOString(),
    })
  }
  return { response: json(200, { ok: true }) }
}

// --- Member investments (public read for the dashboard) ----------------------
async function handleMemberInvestments(email) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const { data, error } = await supabase
    .from('investments')
    .select('*')
    .eq('member_email', email)
    .order('created_at', { ascending: true })
  if (error) return { error: json(500, { error: error.message }) }
  return { response: json(200, { investments: (data ?? []).map(investmentRow) }) }
}

async function loadCryptoSettings() {
  const { data, error } = await supabase.from('crypto_settings').select('*').eq('id', 1).maybeSingle()
  if (error) return { error }
  return { settings: data ? cryptoSettingsRow(data) : defaultCryptoSettings }
}

async function handleCryptoSettingsGet() {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const result = await loadCryptoSettings()
  if (result.error) return { error: json(500, { error: result.error.message }) }
  return { response: json(200, { settings: result.settings }) }
}

async function handleCryptoSettingsPut(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const minSendUsd = Number(body?.minSendUsd)
  const minTradeUsd = Number(body?.minTradeUsd)
  const maxTradeUsd = Number(body?.maxTradeUsd)
  const cardFeePercent = Number(body?.cardFeePercent)
  if (!Number.isFinite(minSendUsd) || minSendUsd < 0) {
    return { error: json(400, { error: 'Minimum send amount must be zero or greater.' }) }
  }
  if (!Number.isFinite(minTradeUsd) || minTradeUsd <= 0) {
    return { error: json(400, { error: 'Minimum trade amount must be greater than zero.' }) }
  }
  if (!Number.isFinite(maxTradeUsd) || maxTradeUsd < minTradeUsd) {
    return { error: json(400, { error: 'Maximum trade amount must be at least the minimum.' }) }
  }
  if (!Number.isFinite(cardFeePercent) || cardFeePercent < 0 || cardFeePercent > 15) {
    return { error: json(400, { error: 'Card fee must be between 0% and 15%.' }) }
  }
  const { data, error } = await supabase
    .from('crypto_settings')
    .upsert({
      id: 1,
      send_enabled: body?.sendEnabled !== false,
      receive_enabled: body?.receiveEnabled !== false,
      buy_enabled: body?.buyEnabled !== false,
      sell_enabled: body?.sellEnabled !== false,
      allow_balance_funding: body?.allowBalanceFunding !== false,
      allow_card_funding: body?.allowCardFunding !== false,
      min_send_usd: Math.round(minSendUsd * 100) / 100,
      min_trade_usd: Math.round(minTradeUsd * 100) / 100,
      max_trade_usd: Math.round(maxTradeUsd * 100) / 100,
      card_fee_percent: Math.round(cardFeePercent * 100) / 100,
      confirmation_note: String(body?.confirmationNote ?? '').trim().slice(0, 240),
      trade_confirmation_note: String(body?.tradeConfirmationNote ?? '').trim().slice(0, 240),
      updated_at: new Date().toISOString(),
    })
    .select()
    .maybeSingle()
  if (error) {
    return {
      error: json(400, {
        error: isConversionSchemaError(error.message) ? conversionSchemaMessage : error.message,
      }),
    }
  }
  return { response: json(200, { settings: cryptoSettingsRow(data ?? {}) }) }
}

function isConversionSchemaError(message) {
  return /price_usd|affects_balance|funding_source|buy_enabled|sell_enabled|allow_balance_funding|allow_card_funding|min_trade_usd|max_trade_usd|card_fee_percent|trade_confirmation_note|schema cache|does not exist/i.test(
    message ?? '',
  )
}

const conversionSchemaMessage =
  'Crypto conversion schema is missing. Run supabase/crypto-conversion-migration.sql in the Supabase SQL editor, then retry.'

const CRYPTO_ADDRESS = /^[A-Za-z0-9:_-]{12,128}$/
const roundUnits = (value) => Math.round(value * 1e8) / 1e8
const roundUsd = (value) => Math.round(value * 100) / 100

async function handleMemberCryptoSend(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }

  const email = String(body?.email ?? '').trim().toLowerCase()
  const investmentId = String(body?.investmentId ?? '').trim()
  const address = String(body?.address ?? '').trim()
  const memo = String(body?.memo ?? '').trim().slice(0, 120)
  const amountUnits = Number(body?.amountUnits)

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: json(400, { error: 'A valid member email is required.' }) }
  }
  if (!investmentId) return { error: json(400, { error: 'Select a crypto asset to send.' }) }
  if (!CRYPTO_ADDRESS.test(address)) {
    return { error: json(400, { error: 'Enter a valid destination wallet address.' }) }
  }
  if (!Number.isFinite(amountUnits) || amountUnits <= 0) {
    return { error: json(400, { error: 'Enter an amount greater than zero.' }) }
  }

  const restrictions = await loadMemberRestrictions(email)
  if (restrictions.suspended) return { error: json(403, { error: 'Account suspended.' }) }
  if (restrictions.irsHold) {
    return { error: json(403, { error: 'Withdrawals are paused while an IRS hold is active.' }) }
  }

  const { data: holding, error: holdingError } = await supabase
    .from('investments')
    .select('*')
    .eq('id', investmentId)
    .eq('member_email', email)
    .maybeSingle()
  if (holdingError) return { error: json(500, { error: holdingError.message }) }
  if (!holding) return { error: json(404, { error: 'Crypto holding not found.' }) }

  const units = Number(holding.units ?? 0)
  if (units <= 0) return { error: json(400, { error: 'This holding has no available balance.' }) }
  if (amountUnits > units) return { error: json(400, { error: 'Amount exceeds your available balance.' }) }

  const settingsResult = await loadCryptoSettings()
  if (settingsResult.error) return { error: json(500, { error: settingsResult.error.message }) }
  const settings = settingsResult.settings
  if (!settings.sendEnabled) return { error: json(403, { error: 'Crypto sends are currently paused.' }) }

  const valueUsd = roundUsd((Number(holding.cost_basis_usd ?? 0) / units) * amountUnits)
  if (settings.minSendUsd > 0 && valueUsd < settings.minSendUsd) {
    return {
      error: json(400, { error: `The minimum crypto send is $${settings.minSendUsd.toFixed(2)}.` }),
    }
  }

  const nextUnits = roundUnits(Math.max(0, units - amountUnits))
  const nextValue = nextUnits === 0 ? 0 : roundUsd(Math.max(0, Number(holding.cost_basis_usd ?? 0) - valueUsd))

  const { data: updated, error: updateError } = await supabase
    .from('investments')
    .update({ units: nextUnits, cost_basis_usd: nextValue, updated_at: new Date().toISOString() })
    .eq('id', holding.id)
    .select()
    .maybeSingle()
  if (updateError) return { error: json(400, { error: updateError.message }) }
  if (!updated) return { error: json(404, { error: 'Crypto holding not found.' }) }

  const { data: sentTransaction, error: transactionError } = await supabase
    .from('transactions')
    .insert({
      member_email: email,
      name: `Send ${holding.symbol}`,
      datetime: new Date().toISOString(),
      type: 'debit',
      status: 'successful',
      amount: valueUsd,
      category: 'Crypto',
      affects_balance: false,
      funding_source: 'crypto',
    })
    .select()
    .maybeSingle()
  if (transactionError) {
    const missingColumns = /affects_balance|funding_source|schema cache|does not exist/i.test(transactionError.message ?? '')
    if (!missingColumns) {
      await supabase
        .from('investments')
        .update({
          units: holding.units,
          cost_basis_usd: holding.cost_basis_usd,
          updated_at: holding.updated_at ?? new Date().toISOString(),
        })
        .eq('id', holding.id)
      return { error: json(400, { error: transactionError.message }) }
    }
  }

  const settledTransaction = sentTransaction ? transactionRow(sentTransaction) : null
  if (settledTransaction) await maybeNotifySettlement(settledTransaction, { action: 'create' })

  return {
    response: json(200, {
      ok: true,
      investment: investmentRow(updated),
      transaction: settledTransaction,
      transfer: {
        symbol: holding.symbol,
        name: holding.name ?? '',
        units: amountUnits,
        valueUsd,
        address,
        network: holding.network ?? '',
        memo,
      },
    }),
  }
}

const holdingPrice = (holding) => {
  const explicit = Number(holding.price_usd ?? 0)
  if (explicit > 0) return explicit
  const units = Number(holding.units ?? 0)
  return units > 0 ? Number(holding.cost_basis_usd ?? 0) / units : 0
}

async function handleMemberCryptoTrade(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }

  const email = String(body?.email ?? '').trim().toLowerCase()
  const investmentId = String(body?.investmentId ?? '').trim()
  const side = body?.side === 'sell' ? 'sell' : body?.side === 'buy' ? 'buy' : ''
  const fundingSource = body?.fundingSource === 'card' ? 'card' : 'balance'
  const amountUsd = Number(body?.amountUsd)
  const cardLast4 = String(body?.cardLast4 ?? '').trim()
  const cardBrand = String(body?.cardBrand ?? '').trim().slice(0, 24)

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: json(400, { error: 'A valid member email is required.' }) }
  }
  if (!investmentId) return { error: json(400, { error: 'Select a crypto asset.' }) }
  if (!side) return { error: json(400, { error: 'Select buy or sell.' }) }
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
    return { error: json(400, { error: 'Enter an amount greater than zero.' }) }
  }
  if (side === 'buy' && fundingSource === 'card' && !/^\d{4}$/.test(cardLast4)) {
    return { error: json(400, { error: 'Select a valid card ending in four digits.' }) }
  }

  const restrictions = await loadMemberRestrictions(email)
  if (restrictions.suspended) return { error: json(403, { error: 'Account suspended.' }) }
  if (side === 'sell' && restrictions.irsHold) {
    return { error: json(403, { error: 'Sales are paused while an IRS hold is active.' }) }
  }

  const settingsResult = await loadCryptoSettings()
  if (settingsResult.error) return { error: json(500, { error: settingsResult.error.message }) }
  const settings = settingsResult.settings

  if (side === 'buy' && !settings.buyEnabled) {
    return { error: json(403, { error: 'Crypto purchases are currently paused.' }) }
  }
  if (side === 'sell' && !settings.sellEnabled) {
    return { error: json(403, { error: 'Crypto sales are currently paused.' }) }
  }
  if (side === 'buy' && fundingSource === 'balance' && !settings.allowBalanceFunding) {
    return { error: json(403, { error: 'Account balance funding is currently unavailable.' }) }
  }
  if (side === 'buy' && fundingSource === 'card' && !settings.allowCardFunding) {
    return { error: json(403, { error: 'Card funding is currently unavailable.' }) }
  }
  if (amountUsd < settings.minTradeUsd) {
    return { error: json(400, { error: `The minimum crypto trade is $${settings.minTradeUsd.toFixed(2)}.` }) }
  }
  if (settings.maxTradeUsd > 0 && amountUsd > settings.maxTradeUsd) {
    return { error: json(400, { error: `The maximum crypto trade is $${settings.maxTradeUsd.toFixed(2)}.` }) }
  }

  const { data: holding, error: holdingError } = await supabase
    .from('investments')
    .select('*')
    .eq('id', investmentId)
    .eq('member_email', email)
    .maybeSingle()
  if (holdingError) return { error: json(500, { error: holdingError.message }) }
  if (!holding) return { error: json(404, { error: 'Crypto holding not found.' }) }

  const units = Number(holding.units ?? 0)
  const currentValue = Number(holding.cost_basis_usd ?? 0)
  const price = holdingPrice(holding)
  if (!Number.isFinite(price) || price <= 0) {
    return { error: json(400, { error: 'A current price is not configured for this asset.' }) }
  }

  const cardFee = side === 'buy' && fundingSource === 'card' ? roundUsd((amountUsd * settings.cardFeePercent) / 100) : 0
  const total = roundUsd(amountUsd + cardFee)
  let nextUnits = units
  let nextValue = currentValue
  let transactionAmount = amountUsd
  let transactionType = 'debit'
  let name = ''
  let affectsBalance = true

  if (side === 'buy') {
    if (fundingSource === 'balance') {
      const balance = await handleMemberBalance(email)
      if (balance === null) return { error: json(500, { error: 'Could not load your account balance.' }) }
      if (total > balance) return { error: json(400, { error: 'Insufficient account balance for this purchase.' }) }
      affectsBalance = true
      transactionAmount = amountUsd
      name = `Buy ${holding.symbol}`
    } else {
      affectsBalance = false
      transactionAmount = total
      name = `Buy ${holding.symbol} (card •••• ${cardLast4})`
    }
    nextUnits = roundUnits(units + amountUsd / price)
    nextValue = roundUsd(currentValue + amountUsd)
  } else {
    if (amountUsd > currentValue + 0.005) {
      return { error: json(400, { error: 'Amount exceeds the value of this holding.' }) }
    }
    const unitsToSell = units > 0 && currentValue > 0 ? (amountUsd / currentValue) * units : 0
    nextUnits = roundUnits(Math.max(0, units - unitsToSell))
    nextValue = nextUnits === 0 ? 0 : roundUsd(Math.max(0, currentValue - amountUsd))
    transactionAmount = amountUsd
    transactionType = 'credit'
    affectsBalance = true
    name = `Sell ${holding.symbol}`
  }

  const { data: updated, error: updateError } = await supabase
    .from('investments')
    .update({
      units: nextUnits,
      cost_basis_usd: nextValue,
      updated_at: new Date().toISOString(),
    })
    .eq('id', holding.id)
    .select()
    .maybeSingle()
  if (updateError) return { error: json(400, { error: updateError.message }) }
  if (!updated) return { error: json(404, { error: 'Crypto holding not found.' }) }

  const { data: transaction, error: transactionError } = await supabase
    .from('transactions')
    .insert({
      member_email: email,
      name,
      datetime: new Date().toISOString(),
      type: transactionType,
      status: 'successful',
      amount: transactionAmount,
      category: 'Crypto',
      affects_balance: affectsBalance,
      funding_source: side === 'sell' ? 'balance' : fundingSource,
    })
    .select()
    .maybeSingle()
  if (transactionError) {
    await supabase
      .from('investments')
      .update({
        units: holding.units,
        cost_basis_usd: holding.cost_basis_usd,
        updated_at: holding.updated_at ?? new Date().toISOString(),
      })
      .eq('id', holding.id)
    return {
      error: json(400, {
        error: isConversionSchemaError(transactionError.message) ? conversionSchemaMessage : transactionError.message,
      }),
    }
  }

  const settledTransaction = transaction ? transactionRow(transaction) : null
  if (settledTransaction) await maybeNotifySettlement(settledTransaction, { action: 'create' })

  return {
    response: json(200, {
      ok: true,
      side,
      fundingSource: side === 'sell' ? 'balance' : fundingSource,
      fee: cardFee,
      total,
      investment: investmentRow(updated),
      transaction: settledTransaction,
      card: fundingSource === 'card' && side === 'buy' ? { brand: cardBrand, last4: cardLast4 } : null,
    }),
  }
}

// --- Cards ------------------------------------------------------------------
const isCardSchemaError = (message) =>
  /cards|card_settings|cards_enabled|issuance_fee_usd|issuance_note|schema cache|does not exist/i.test(message ?? '')

const cardSchemaMessage = 'Card schema is missing. Run supabase/cards-migration.sql in the Supabase SQL editor, then retry.'

const cardNetwork = (value) => (value === 'Mastercard' ? 'Mastercard' : 'VISA')
const cardTint = (value) => (value === 'gold' ? 'gold' : 'navy')
const normalizeCardNumber = (value, network) => {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (digits.length === 16) return digits
  const prefix = cardNetwork(network) === 'Mastercard' ? '5' : '4'
  return prefix + Array.from({ length: 15 }, () => Math.floor(Math.random() * 10)).join('')
}
const normalizeCardExpiry = (value) => {
  const expiry = String(value ?? '').trim()
  if (/^\d{2}\/\d{2}$/.test(expiry)) return expiry
  const now = new Date()
  return `${String(now.getMonth() + 1).padStart(2, '0')}/${String((now.getFullYear() + 4) % 100).padStart(2, '0')}`
}
const nameFromEmail = (email) => {
  const local = String(email ?? '').split('@')[0]?.trim()
  if (!local) return 'Member'
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

async function loadCardSettings() {
  const { data, error } = await supabase.from('card_settings').select('*').eq('id', 1).maybeSingle()
  if (error) return { error }
  return { settings: data ? cardSettingsRow(data) : defaultCardSettings }
}

async function handleCardSettingsGet() {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const result = await loadCardSettings()
  if (result.error) {
    const missing = isCardSchemaError(result.error.message)
    return { error: json(missing ? 503 : 500, { error: missing ? cardSchemaMessage : result.error.message }) }
  }
  return { response: json(200, { settings: result.settings }) }
}

async function handleCardSettingsPut(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const issuanceFeeUsd = Number(body?.issuanceFeeUsd)
  if (!Number.isFinite(issuanceFeeUsd) || issuanceFeeUsd < 0) {
    return { error: json(400, { error: 'Card issuance price must be zero or greater.' }) }
  }
  const { data, error } = await supabase
    .from('card_settings')
    .upsert({
      id: 1,
      cards_enabled: body?.cardsEnabled !== false,
      issuance_fee_usd: roundUsd(issuanceFeeUsd),
      issuance_note: String(body?.issuanceNote ?? '').trim().slice(0, 240),
      updated_at: new Date().toISOString(),
    })
    .select()
    .maybeSingle()
  if (error) {
    const missing = isCardSchemaError(error.message)
    return { error: json(missing ? 503 : 400, { error: missing ? cardSchemaMessage : error.message }) }
  }
  return { response: json(200, { settings: cardSettingsRow(data ?? {}) }) }
}

// --- Deposit settings -------------------------------------------------------
const isDepositSchemaError = (message) =>
  /deposit_settings|deposits_enabled|schema cache|does not exist/i.test(message ?? '')

const depositSchemaMessage =
  'Deposit schema is missing. Run supabase/deposit-settings-migration.sql in the Supabase SQL editor, then retry.'

const defaultDepositSettings = {
  depositsEnabled: true,
}

const depositSettingsRow = (row) => ({
  depositsEnabled: row.deposits_enabled !== false,
})

async function loadDepositSettings() {
  const { data, error } = await supabase.from('deposit_settings').select('*').eq('id', 1).maybeSingle()
  if (error) return { error }
  return { settings: data ? depositSettingsRow(data) : defaultDepositSettings }
}

async function handleDepositSettingsGet() {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const result = await loadDepositSettings()
  if (result.error) {
    const missing = isDepositSchemaError(result.error.message)
    return { error: json(missing ? 503 : 500, { error: missing ? depositSchemaMessage : result.error.message }) }
  }
  return { response: json(200, { settings: result.settings }) }
}

async function handleDepositSettingsPut(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const { data, error } = await supabase
    .from('deposit_settings')
    .upsert({
      id: 1,
      deposits_enabled: body?.depositsEnabled !== false,
      updated_at: new Date().toISOString(),
    })
    .select()
    .maybeSingle()
  if (error) {
    const missing = isDepositSchemaError(error.message)
    return { error: json(missing ? 503 : 400, { error: missing ? depositSchemaMessage : error.message }) }
  }
  return { response: json(200, { settings: data ? depositSettingsRow(data) : defaultDepositSettings }) }
}

// --- Payment settings -------------------------------------------------------
const isPaymentSchemaError = (message) =>
  /payment_settings|payments_enabled|schema cache|does not exist/i.test(message ?? '')

const paymentSchemaMessage =
  'Payment schema is missing. Run supabase/payment-settings-migration.sql in the Supabase SQL editor, then retry.'

const defaultPaymentSettings = {
  paymentsEnabled: true,
}

const paymentSettingsRow = (row) => ({
  paymentsEnabled: row.payments_enabled !== false,
})

async function loadPaymentSettings() {
  const { data, error } = await supabase.from('payment_settings').select('*').eq('id', 1).maybeSingle()
  if (error) return { error }
  return { settings: data ? paymentSettingsRow(data) : defaultPaymentSettings }
}

async function handlePaymentSettingsGet() {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const result = await loadPaymentSettings()
  if (result.error) {
    const missing = isPaymentSchemaError(result.error.message)
    return { error: json(missing ? 503 : 500, { error: missing ? paymentSchemaMessage : result.error.message }) }
  }
  return { response: json(200, { settings: result.settings }) }
}

async function handlePaymentSettingsPut(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const { data, error } = await supabase
    .from('payment_settings')
    .upsert({
      id: 1,
      payments_enabled: body?.paymentsEnabled !== false,
      updated_at: new Date().toISOString(),
    })
    .select()
    .maybeSingle()
  if (error) {
    const missing = isPaymentSchemaError(error.message)
    return { error: json(missing ? 503 : 400, { error: missing ? paymentSchemaMessage : error.message }) }
  }
  return { response: json(200, { settings: data ? paymentSettingsRow(data) : defaultPaymentSettings }) }
}

async function handleMemberCards(email) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { response: json(200, { cards: [] }) }
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('member_email', email)
    .order('created_at', { ascending: true })
  if (error) {
    const missing = isCardSchemaError(error.message)
    return { error: json(missing ? 503 : 500, { error: missing ? cardSchemaMessage : error.message }) }
  }
  return { response: json(200, { cards: (data ?? []).map(cardRow) }) }
}

async function handleMemberCardApply(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }

  const email = String(body?.email ?? '').trim().toLowerCase()
  const label = String(body?.label ?? '').trim().slice(0, 60) || 'Virtual card'
  const network = cardNetwork(body?.network)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: json(400, { error: 'A valid member email is required.' }) }
  }

  const restrictions = await loadMemberRestrictions(email)
  if (restrictions.suspended) return { error: json(403, { error: 'Account suspended.' }) }
  if (restrictions.irsHold) {
    return { error: json(403, { error: 'Card applications are paused while an IRS hold is active.' }) }
  }

  const settingsResult = await loadCardSettings()
  if (settingsResult.error) {
    const missing = isCardSchemaError(settingsResult.error.message)
    return { error: json(missing ? 503 : 500, { error: missing ? cardSchemaMessage : settingsResult.error.message }) }
  }
  const settings = settingsResult.settings
  if (!settings.cardsEnabled) return { error: json(403, { error: 'Card applications are currently paused.' }) }

  const { data: member, error: memberError } = await supabase
    .from('members')
    .select('name')
    .eq('email', email)
    .maybeSingle()
  if (memberError) return { error: json(500, { error: memberError.message }) }

  const fee = roundUsd(settings.issuanceFeeUsd)
  const balance = await handleMemberBalance(email)
  if (balance === null) return { error: json(500, { error: 'Could not load your account balance.' }) }
  if (fee > balance + 0.005) {
    return {
      error: json(400, {
        error: `Insufficient balance. This card costs $${fee.toFixed(2)} and your available balance is $${balance.toFixed(2)}.`,
      }),
    }
  }

  const holder = (member?.name?.trim() || nameFromEmail(email)).toUpperCase().slice(0, 40)
  const { data: card, error: cardError } = await supabase
    .from('cards')
    .insert({
      member_email: email,
      label,
      holder,
      number: normalizeCardNumber('', network),
      expiry: normalizeCardExpiry(''),
      frozen: false,
      network,
      tint: cardTint(body?.tint) === 'gold' ? 'gold' : network === 'Mastercard' ? 'gold' : 'navy',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .maybeSingle()
  if (cardError) {
    const missing = isCardSchemaError(cardError.message)
    return { error: json(missing ? 503 : 400, { error: missing ? cardSchemaMessage : cardError.message }) }
  }

  let transaction = null
  if (fee > 0) {
    const { data: inserted, error: transactionError } = await supabase
      .from('transactions')
      .insert({
        member_email: email,
        name: `Card activation — ${label}`,
        datetime: new Date().toISOString(),
        type: 'debit',
        status: 'successful',
        amount: fee,
        category: 'Cards',
        affects_balance: true,
        funding_source: 'balance',
      })
      .select()
      .maybeSingle()
    if (transactionError) {
      await supabase.from('cards').delete().eq('id', card.id)
      return { error: json(400, { error: transactionError.message }) }
    }
    transaction = inserted
  }

  const settledTransaction = transaction ? transactionRow(transaction) : null
  if (settledTransaction) await maybeNotifySettlement(settledTransaction, { action: 'create' })

  return {
    response: json(200, {
      ok: true,
      card: cardRow(card),
      fee,
      balance: roundUsd(Math.max(0, balance - fee)),
      transaction: settledTransaction,
    }),
  }
}

async function handleMemberCardUpdate(id, body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const email = String(body?.email ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: json(400, { error: 'A valid member email is required.' }) }
  }
  if (!body || body.frozen === undefined) {
    return { error: json(400, { error: 'Choose whether to freeze the card.' }) }
  }
  const { data, error } = await supabase
    .from('cards')
    .update({ frozen: Boolean(body.frozen), updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('member_email', email)
    .select()
    .maybeSingle()
  if (error) {
    const missing = isCardSchemaError(error.message)
    return { error: json(missing ? 503 : 400, { error: missing ? cardSchemaMessage : error.message }) }
  }
  if (!data) return { error: json(404, { error: 'Card not found.' }) }
  return { response: json(200, { card: cardRow(data) }) }
}

// --- Member deposit (public write for the dashboard "Add money" flow) --------
// A deposit is a single successful credit transaction that affects the balance.
async function handleMemberDeposit(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }

  const email = String(body?.email ?? '').trim().toLowerCase()
  const source = String(body?.source ?? '').trim().slice(0, 80) || 'Bank transfer'
  const amountUsd = Number(body?.amountUsd)

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: json(400, { error: 'A valid member email is required.' }) }
  }
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
    return { error: json(400, { error: 'Enter an amount greater than zero.' }) }
  }
  if (amountUsd > 250000) {
    return { error: json(400, { error: 'Single deposits are limited to $250,000.' }) }
  }

  const restrictions = await loadMemberRestrictions(email)
  if (restrictions.suspended) return { error: json(403, { error: 'Account suspended.' }) }

  const settingsResult = await loadDepositSettings()
  if (settingsResult.error) {
    const missing = isDepositSchemaError(settingsResult.error.message)
    return { error: json(missing ? 503 : 500, { error: missing ? depositSchemaMessage : settingsResult.error.message }) }
  }
  if (!settingsResult.settings.depositsEnabled) {
    return { error: json(403, { error: 'Deposits are currently paused.' }) }
  }

  const { data: transaction, error } = await supabase
    .from('transactions')
    .insert({
      member_email: email,
      name: source,
      datetime: new Date().toISOString(),
      type: 'credit',
      status: 'successful',
      amount: roundUsd(amountUsd),
      category: 'Deposit',
      affects_balance: true,
      funding_source: 'external',
    })
    .select()
    .maybeSingle()
  if (error) return { error: json(400, { error: error.message }) }

  const settledTransaction = transaction ? transactionRow(transaction) : null
  if (settledTransaction) await maybeNotifySettlement(settledTransaction, { action: 'create' })

  const balance = await handleMemberBalance(email)
  return {
    response: json(200, {
      ok: true,
      transaction: settledTransaction,
      balance: balance ?? 0,
    }),
  }
}

// --- Bank transfer identifier rules (mirror the dashboard form) -------------
const ROUTING_NUMBER_PATTERN = /^\d{9}$/
// SWIFT/BIC: 6 letters (bank code) + 2 alphanumeric (country/location)
// + optional 3 alphanumeric (branch code).
const SWIFT_BIC_PATTERN = /^[A-Za-z]{6}[A-Za-z0-9]{2}(?:[A-Za-z0-9]{3})?$/
// Account number / IBAN: alphanumeric only, 5–34 characters.
const ACCOUNT_NUMBER_PATTERN = /^[A-Za-z0-9]{5,34}$/

// Only trim/normalise here; do not truncate, so over-length identifiers fail
// the length-checking regexes below instead of being silently shortened.
const normalizeBankIdentifier = (value) => String(value ?? '').trim().replace(/\s+/g, '')

// The transfer form sends transferType only for bank transfers. When present,
// enforce the same rules as the client and return the values to persist.
function parseTransferDetails(body) {
  const rawType = String(body?.transferType ?? '').trim().toLowerCase()
  const transferType = rawType === 'international' ? 'international' : rawType === 'domestic' ? 'domestic' : ''

  if (!transferType) {
    return {
      details: {
        transferType: '',
        bankName: '',
        routingNumber: '',
        swiftCode: '',
        intermediarySwiftCode: '',
        accountNumber: '',
      },
    }
  }

  const bankName = String(body?.bankName ?? '').trim()
  const routingNumber = normalizeBankIdentifier(body?.routingNumber)
  const swiftCode = normalizeBankIdentifier(body?.swiftCode).toUpperCase()
  const intermediarySwiftCode = normalizeBankIdentifier(body?.intermediarySwiftCode).toUpperCase()
  const accountNumber = normalizeBankIdentifier(body?.accountNumber)

  if (!bankName) {
    return { error: 'Bank name is required.' }
  }
  if (bankName.length > 120) {
    return { error: 'Bank name must be 120 characters or fewer.' }
  }

  if (transferType === 'domestic') {
    if (!ROUTING_NUMBER_PATTERN.test(routingNumber)) {
      return { error: 'Routing number must be exactly 9 digits.' }
    }
  } else {
    if (!SWIFT_BIC_PATTERN.test(swiftCode)) {
      return { error: 'SWIFT/BIC must be 8 or 11 characters and start with 6 letters.' }
    }
    // Intermediary SWIFT/BIC is optional, but when supplied it must be valid.
    if (intermediarySwiftCode && !SWIFT_BIC_PATTERN.test(intermediarySwiftCode)) {
      return { error: 'Intermediary SWIFT/BIC must be 8 or 11 characters and start with 6 letters.' }
    }
  }

  if (!ACCOUNT_NUMBER_PATTERN.test(accountNumber)) {
    return { error: 'Account number must be 5–34 letters and numbers.' }
  }

  return {
    details: {
      transferType,
      bankName,
      routingNumber: transferType === 'domestic' ? routingNumber : '',
      swiftCode: transferType === 'international' ? swiftCode : '',
      intermediarySwiftCode: transferType === 'international' ? intermediarySwiftCode : '',
      accountNumber,
    },
  }
}

// True when a write failed because the transfer-details migration has not been
// applied yet, so callers can retry without the new columns.
const isMissingTransferSchemaError = (message) => {
  const text = String(message ?? '')
  return (
    /transfer_type|bank_name|routing_number|swift_code|intermediary_swift_code|account_number/i.test(text) &&
    /column|does not exist|schema cache/i.test(text)
  )
}

// --- Member payment (public write for transfer flows) ------------------------
// Send/Zelle/Transfer/Pay-bill all debit the balance as a single atomic
// transaction, mirroring the deposit flow.
async function handleMemberPayment(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }

  const email = String(body?.email ?? '').trim().toLowerCase()
  const name = String(body?.name ?? '').trim().slice(0, 120)
  const category = String(body?.category ?? '').trim().slice(0, 40) || 'Transfer'
  const amountUsd = Number(body?.amountUsd)

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: json(400, { error: 'A valid member email is required.' }) }
  }
  if (!name) return { error: json(400, { error: 'Enter a recipient or payee.' }) }
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
    return { error: json(400, { error: 'Enter an amount greater than zero.' }) }
  }

  const transferResult = parseTransferDetails(body)
  if (transferResult.error) return { error: json(400, { error: transferResult.error }) }
  const transferDetails = transferResult.details

  const settingsResult = await loadPaymentSettings()
  if (settingsResult.error) {
    const missing = isPaymentSchemaError(settingsResult.error.message)
    return { error: json(missing ? 503 : 500, { error: missing ? paymentSchemaMessage : settingsResult.error.message }) }
  }
  if (!settingsResult.settings.paymentsEnabled) {
    return { error: json(403, { error: 'Payments are currently paused.' }) }
  }

  const restrictions = await loadMemberRestrictions(email)
  if (restrictions.suspended) return { error: json(403, { error: 'Account suspended.' }) }
  if (restrictions.irsHold) {
    return { error: json(403, { error: 'Withdrawals are paused while an IRS hold is active.' }) }
  }

  const balance = await handleMemberBalance(email)
  if (balance === null) {
    return { error: json(500, { error: 'Could not load your account balance.' }) }
  }
  if (amountUsd > balance + 0.005) {
    return { error: json(400, { error: 'Insufficient account balance for this payment.' }) }
  }

  const basePayload = {
    member_email: email,
    name,
    datetime: new Date().toISOString(),
    type: 'debit',
    status: 'successful',
    amount: roundUsd(amountUsd),
    category,
    affects_balance: true,
    funding_source: 'balance',
  }
  const transferPayload = transferDetails.transferType
    ? {
        transfer_type: transferDetails.transferType,
        bank_name: transferDetails.bankName,
        routing_number: transferDetails.routingNumber,
        swift_code: transferDetails.swiftCode,
        intermediary_swift_code: transferDetails.intermediarySwiftCode,
        account_number: transferDetails.accountNumber,
      }
    : {}

  let { data: transaction, error } = await supabase
    .from('transactions')
    .insert({ ...basePayload, ...transferPayload })
    .select()
    .maybeSingle()

  // Keep transfers working if the bank-name migration has not been run yet.
  // Retry with the original identifier columns first, then without them.
  if (error && transferPayload.transfer_type && isMissingTransferSchemaError(error.message)) {
    const legacyTransferPayload = { ...transferPayload }
    delete legacyTransferPayload.bank_name
    ;({ data: transaction, error } = await supabase
      .from('transactions')
      .insert({ ...basePayload, ...legacyTransferPayload })
      .select()
      .maybeSingle())
    if (error && isMissingTransferSchemaError(error.message)) {
      ;({ data: transaction, error } = await supabase
        .from('transactions')
        .insert(basePayload)
        .select()
        .maybeSingle())
    }
  }

  if (error) return { error: json(400, { error: error.message }) }

  const settledTransaction = transaction ? transactionRow(transaction) : null
  if (settledTransaction) await maybeNotifySettlement(settledTransaction, { action: 'create' })

  return {
    response: json(200, {
      ok: true,
      transaction: settledTransaction,
      balance: roundUsd(Math.max(0, balance - amountUsd)),
    }),
  }
}

// --- Member status (public read for the dashboard) ---------------------------
async function handleMemberBalance(email) {
  let { data, error } = await supabase
    .from('transactions')
    .select('amount, type, status, affects_balance')
    .eq('member_email', email)
  if (error) {
    const fallback = await supabase
      .from('transactions')
      .select('amount, type, status')
      .eq('member_email', email)
    data = fallback.data
    error = fallback.error
  }
  if (error) return null
  return (data ?? []).reduce((sum, tx) => {
    if (tx.status !== 'successful' || tx.affects_balance === false) return sum
    const amount = Math.abs(Number(tx.amount ?? 0))
    return sum + (tx.type === 'credit' ? amount : -amount)
  }, 0)
}

// Returns the member's restriction flags. A read error is treated as "not
// restricted" so a transient query problem never hard-blocks a member.
async function loadMemberRestrictions(email) {
  const { data, error } = await supabase
    .from('members')
    .select('suspended, irs_hold')
    .eq('email', email)
    .maybeSingle()
  if (error) return { suspended: false, irsHold: false }
  return { suspended: Boolean(data?.suspended), irsHold: Boolean(data?.irs_hold) }
}

async function handleMemberStatus(email) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  if (!email) {
    return {
      response: json(200, {
        name: '',
        email: '',
        irsHold: false,
        suspended: false,
        status: 'pending',
        accountNumber: null,
        routingNumber: null,
        balance: 0,
      }),
    }
  }
  const { data, error } = await supabase
    .from('members')
    .select('name, email, irs_hold, suspended, status, account_number, routing_number')
    .eq('email', email)
    .maybeSingle()
  if (error) return { error: json(500, { error: error.message }) }
  const balance = await handleMemberBalance(email)
  return {
    response: json(200, {
      name: data?.name ?? '',
      email: data?.email ?? email,
      irsHold: Boolean(data?.irs_hold),
      suspended: Boolean(data?.suspended),
      status: data?.status ?? 'pending',
      accountNumber: data?.account_number ?? null,
      routingNumber: data?.routing_number ?? null,
      balance: balance ?? 0,
    }),
  }
}

// --- Member transactions (public read for the dashboard) ---------------------
async function handleMemberTransactions(email) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  if (!email) return { response: json(200, { transactions: [] }) }
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('member_email', email)
    .order('datetime', { ascending: false })
  if (error) return { error: json(500, { error: error.message }) }
  return { response: json(200, { transactions: (data ?? []).map(transactionRow) }) }
}

// --- Registration / login ---------------------------------------------------
async function handleRegister(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }

  const name = String(body?.name ?? '').trim()
  const email = String(body?.email ?? '').trim().toLowerCase()
  const phone = String(body?.phone ?? '').trim().slice(0, 40)
  const address = String(body?.address ?? '').trim().slice(0, 240)
  const idDocumentName = String(body?.idDocumentName ?? '').trim().slice(0, 120)
  const idDocumentData = String(body?.idDocumentData ?? '').trim()
  const proofOfAddressName = String(body?.proofOfAddressName ?? '').trim().slice(0, 120)
  const proofOfAddressData = String(body?.proofOfAddressData ?? '').trim()
  const password = String(body?.password ?? '')
  const type = accountType(body?.accountType)

  if (name.length < 2) return { error: json(400, { error: 'Please enter your full name.' }) }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: json(400, { error: 'Please enter a valid email address.' }) }
  if (phone && !/^[+()\d\s.-]{7,40}$/.test(phone)) return { error: json(400, { error: 'Please enter a valid phone number.' }) }
  if (address.length < 8) return { error: json(400, { error: 'Please enter your residential address.' }) }
  if (!idDocumentData.startsWith('data:') || !idDocumentName) return { error: json(400, { error: 'Please upload a valid ID card.' }) }
  if (!proofOfAddressData.startsWith('data:') || !proofOfAddressName) return { error: json(400, { error: 'Please upload proof of address (utility/phone bill).' }) }
  if (idDocumentData.length > 2_800_000 || proofOfAddressData.length > 2_800_000) return { error: json(400, { error: 'Uploaded files are too large. Please use files under 2MB.' }) }
  if (password.length < 6) return { error: json(400, { error: 'Password must be at least 6 characters.' }) }

  const { data: existing } = await supabase.from('members').select('id').eq('email', email).maybeSingle()
  if (existing) return { error: json(409, { error: 'An account with this email already exists.' }) }

  const salt = randomHex(16)
  const hash = await hashPassword(password, salt)
  const { error } = await supabase.from('members').insert({
    email,
    name,
    phone,
    address,
    id_document_name: idDocumentName,
    id_document_data: idDocumentData,
    proof_of_address_name: proofOfAddressName,
    proof_of_address_data: proofOfAddressData,
    status: 'pending',
    account_type: type,
    password_hash: `${salt}:${hash}`,
    account_number: generateAccountNumber(),
    routing_number: generateRoutingNumber(),
    signed_in_at: new Date().toISOString(),
  })
  if (error) return { error: json(500, { error: error.message }) }
  return { response: json(200, { ok: true }) }
}

async function handleLogin(body) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }

  const email = String(body?.email ?? '').trim().toLowerCase()
  const password = String(body?.password ?? '')

  const { data: member } = await supabase
    .from('members')
    .select('id, password_hash, status')
    .eq('email', email)
    .maybeSingle()

  if (!member || !(await verifyPassword(password, member.password_hash))) {
    return { error: json(401, { error: 'Invalid email or password.' }) }
  }
  if (member.status === 'pending') {
    return { error: json(403, { error: 'Your application is still pending review.' }) }
  }
  if (member.status === 'rejected') {
    return { error: json(403, { error: 'Your application was rejected. Please contact support.' }) }
  }

  await supabase.from('members').update({ signed_in_at: new Date().toISOString() }).eq('id', member.id)
  return { response: json(200, { ok: true, email }) }
}

// --- Investment plans (public read) ----------------------------------------
async function handleInvestmentPlans() {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const { data, error } = await supabase
    .from('investment_plans')
    .select('*')
    .eq('is_active', true)
    .order('min_amount', { ascending: true })
  if (error) return { error: json(500, { error: error.message }) }
  return { response: json(200, { plans: (data ?? []).map(planRow) }) }
}

// --- Admin auth -------------------------------------------------------------
async function adminLogin(request, body) {
  const email = String(body?.email ?? '').trim().toLowerCase()
  const password = String(body?.password ?? '')

  if (!adminEmail || !adminPassword) {
    return { response: json(503, { error: 'Admin credentials are not configured.' }) }
  }
  if (email !== adminEmail.toLowerCase() || password !== adminPassword) {
    return { response: json(401, { error: 'Invalid admin credentials.' }) }
  }

  const token = encodeToken({ email, exp: Date.now() + SESSION_MAX_AGE * 1000 })
  return {
    response: json(200, { email, isAdmin: true }, { 'Set-Cookie': sessionCookie(token, request) }),
  }
}

// --- Admin CRUD -------------------------------------------------------------
async function list(table, mapper, orderBy) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const { data, error } = await supabase.from(table).select('*').order(orderBy, { ascending: true })
  if (error) return { error: json(500, { error: error.message }) }
  return { response: json(200, (data ?? []).map(mapper)) }
}

async function create(table, payload) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const { data, error } = await supabase.from(table).insert(payload).select()
  if (error) return { error: json(400, { error: error.message }) }
  return { response: json(200, (data ?? [])[0]) }
}

async function update(table, id, payload) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const { data, error } = await supabase.from(table).update(payload).eq('id', id).select()
  if (error) return { error: json(400, { error: error.message }) }
  return { response: json(200, (data ?? [])[0]) }
}

async function remove(table, id) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  const { error } = await supabase.from(table).delete().eq('id', id)
  if (error) return { error: json(500, { error: error.message }) }
  return { response: json(200, { success: true }) }
}

// --- Request handlers per resource -----------------------------------------
async function handleContent(request, body) {
  const method = request.method
  if (method === 'GET') {
    const result = await fetchPublicContent()
    return result.error ?? result.response
  }
  if (method === 'PUT') {
    const auth = requireAdmin(request)
    if (!auth.ok) return json(auth.status, { error: auth.error })
    const notConfigured = requireBackend()
    if (notConfigured) return notConfigured

    const payload = {
      phone: String(body?.phone ?? '').trim(),
      phone_href: String(body?.phoneHref ?? '').trim(),
      email: String(body?.email ?? '').trim(),
      address: String(body?.address ?? '').trim(),
      hours: String(body?.hours ?? '').trim(),
      routing: String(body?.routing ?? '').trim(),
      updated_at: new Date().toISOString(),
    }
    const { data, error } = await supabase.from('site_content').update(payload).eq('id', 1).select()
    if (error) return json(400, { error: error.message })
    return json(200, data?.[0] ? contentRow(data[0]) : null)
  }
  return json(405, { error: 'Method not allowed.' })
}

function productPayload(body) {
  return {
    kind: String(body?.kind ?? 'services').trim(),
    title: String(body?.title ?? '').trim(),
    description: String(body?.description ?? '').trim(),
    icon: String(body?.icon ?? 'CircleDollarSign').trim(),
    details: Array.isArray(body?.details) ? body.details.map((d) => String(d)) : [],
    to_path: String(body?.to ?? '/contact').trim(),
    cta: String(body?.cta ?? '').trim(),
    sort_order: Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0,
    updated_at: new Date().toISOString(),
  }
}

function ratePayload(body) {
  return {
    rate: String(body?.rate ?? '').trim(),
    label: String(body?.label ?? '').trim(),
    product: String(body?.product ?? '').trim(),
    type: String(body?.type ?? '').trim(),
    note: String(body?.note ?? '').trim(),
    featured: Boolean(body?.featured),
    sort_order: Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0,
    updated_at: new Date().toISOString(),
  }
}

function rateTablePayload(body) {
  return {
    product: String(body?.product ?? '').trim(),
    rate: String(body?.rate ?? '').trim(),
    term: String(body?.term ?? '').trim(),
    type: String(body?.type ?? '').trim(),
    sort_order: Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0,
    updated_at: new Date().toISOString(),
  }
}

const MAX_KYC_FILE_LENGTH = 2_800_000

// Adds a KYC document pair to the payload. Empty data clears the document,
// non-empty data must be a small data URL; invalid values are ignored.
function applyKycDocument(payload, body, dataKey, dataColumn, nameKey, nameColumn) {
  if (body?.[dataKey] === undefined) {
    if (body?.[nameKey] !== undefined) {
      payload[nameColumn] = String(body[nameKey]).trim().slice(0, 120)
    }
    return
  }
  const data = String(body[dataKey] ?? '').trim()
  if (!data) {
    payload[dataColumn] = ''
    payload[nameColumn] = ''
    return
  }
  if (!data.startsWith('data:') || data.length > MAX_KYC_FILE_LENGTH) return
  payload[dataColumn] = data
  if (body?.[nameKey] !== undefined) {
    payload[nameColumn] = String(body[nameKey]).trim().slice(0, 120)
  }
}

function memberPayload(body) {
  const payload = {}
  if (body?.email !== undefined) payload.email = String(body.email).trim().toLowerCase()
  if (body?.name !== undefined) payload.name = String(body.name).trim()
  if (body?.phone !== undefined) payload.phone = String(body.phone).trim().slice(0, 40)
  if (body?.address !== undefined) payload.address = String(body.address).trim().slice(0, 240)
  applyKycDocument(payload, body, 'idDocumentData', 'id_document_data', 'idDocumentName', 'id_document_name')
  applyKycDocument(payload, body, 'proofOfAddressData', 'proof_of_address_data', 'proofOfAddressName', 'proof_of_address_name')
  if (body?.suspended !== undefined) payload.suspended = Boolean(body.suspended)
  if (body?.irsHold !== undefined) payload.irs_hold = Boolean(body.irsHold)
  const status = ['pending', 'approved', 'rejected'].includes(body?.status) ? body.status : undefined
  if (status) payload.status = status
  if (ACCOUNT_TYPES.includes(body?.accountType)) payload.account_type = body.accountType
  return payload
}

function generateAccountNumber() {
  return String(Math.floor(100000000000 + Math.random() * 900000000000))
}

function generateRoutingNumber() {
  return '0210000' + String(Math.floor(10 + Math.random() * 90))
}

function memberCreatePayload(body) {
  const status = ['pending', 'approved', 'rejected'].includes(body?.status) ? body.status : 'pending'
  return {
    email: String(body?.email ?? '').trim().toLowerCase(),
    name: String(body?.name ?? '').trim(),
    phone: String(body?.phone ?? '').trim().slice(0, 40),
    suspended: Boolean(body?.suspended),
    irs_hold: Boolean(body?.irsHold),
    ...memberPayload(body),
    status,
    account_type: ACCOUNT_TYPES.includes(body?.accountType) ? body.accountType : 'personal',
    account_number: generateAccountNumber(),
    routing_number: generateRoutingNumber(),
  }
}

function investmentPayload(body) {
  return {
    member_email: String(body?.memberEmail ?? '').trim().toLowerCase(),
    symbol: String(body?.symbol ?? '').trim(),
    name: String(body?.name ?? '').trim(),
    units: Number.isFinite(Number(body?.units)) ? Number(body.units) : 0,
    cost_basis_usd: Number.isFinite(Number(body?.valueUsd)) ? Number(body.valueUsd) : 0,
    price_usd: Number.isFinite(Number(body?.priceUsd)) ? Number(body.priceUsd) : 0,
    network: String(body?.network ?? '').trim(),
    receive_address: String(body?.receiveAddress ?? '').trim(),
    receive_memo: String(body?.receiveMemo ?? '').trim(),
    updated_at: new Date().toISOString(),
  }
}

const TRANSFER_DETAIL_COLUMNS = ['transfer_type', 'bank_name', 'routing_number', 'swift_code', 'intermediary_swift_code', 'account_number']

function stripTransferDetailColumns(payload) {
  const rest = { ...payload }
  for (const column of TRANSFER_DETAIL_COLUMNS) delete rest[column]
  return rest
}

function transactionPayload(body) {
  const payload = {
    member_email: String(body?.memberEmail ?? '').trim().toLowerCase(),
    name: String(body?.name ?? '').trim(),
    datetime: body?.dateTime ? new Date(body.dateTime).toISOString() : new Date().toISOString(),
    type: ['debit', 'credit'].includes(body?.type) ? body.type : 'debit',
    status: ['successful', 'pending', 'failed'].includes(body?.status) ? body.status : 'successful',
    amount: Number.isFinite(Number(body?.amount)) ? Number(body.amount) : 0,
    category: String(body?.category ?? '').trim() || 'General',
    affects_balance: body?.affectsBalance !== false,
    funding_source: String(body?.fundingSource ?? '').trim(),
  }
  const transferType = ['domestic', 'international'].includes(body?.transferType) ? body.transferType : ''
  if (transferType) {
    payload.transfer_type = transferType
    payload.bank_name = String(body?.bankName ?? '').trim()
    payload.routing_number = String(body?.routingNumber ?? '').trim()
    payload.swift_code = String(body?.swiftCode ?? '').trim().toUpperCase()
    payload.intermediary_swift_code = String(body?.intermediarySwiftCode ?? '').trim().toUpperCase()
    payload.account_number = String(body?.accountNumber ?? '').trim()
  }
  return payload
}

async function createTransaction(payload) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  let { data, error } = await supabase.from('transactions').insert(payload).select()
  if (error && isMissingTransferSchemaError(error.message)) {
    ;({ data, error } = await supabase.from('transactions').insert(stripTransferDetailColumns(payload)).select())
  }
  if (error) return { error: json(400, { error: error.message }) }
  return { response: json(200, (data ?? [])[0]) }
}

async function updateTransaction(id, payload) {
  const notConfigured = requireBackend()
  if (notConfigured) return { error: notConfigured }
  let { data, error } = await supabase.from('transactions').update(payload).eq('id', id).select()
  if (error && isMissingTransferSchemaError(error.message)) {
    ;({ data, error } = await supabase.from('transactions').update(stripTransferDetailColumns(payload)).eq('id', id).select())
  }
  if (error) return { error: json(400, { error: error.message }) }
  return { response: json(200, (data ?? [])[0]) }
}

function cardUpdatePayload(body) {
  const payload = {}
  if (body?.memberEmail !== undefined) payload.member_email = String(body.memberEmail).trim().toLowerCase()
  if (body?.label !== undefined) payload.label = String(body.label).trim() || 'Virtual card'
  if (body?.holder !== undefined) payload.holder = String(body.holder).trim().toUpperCase().slice(0, 40)
  if (body?.number !== undefined) payload.number = normalizeCardNumber(body.number, body?.network)
  if (body?.expiry !== undefined) payload.expiry = normalizeCardExpiry(body.expiry)
  if (body?.frozen !== undefined) payload.frozen = Boolean(body.frozen)
  if (body?.network !== undefined) payload.network = cardNetwork(body.network)
  if (body?.tint !== undefined) payload.tint = cardTint(body.tint)
  payload.updated_at = new Date().toISOString()
  return payload
}

function cardCreatePayload(body) {
  const network = cardNetwork(body?.network)
  return {
    member_email: String(body?.memberEmail ?? '').trim().toLowerCase(),
    label: String(body?.label ?? '').trim() || 'Virtual card',
    holder: String(body?.holder ?? '').trim().toUpperCase().slice(0, 40),
    number: normalizeCardNumber(body?.number, network),
    expiry: normalizeCardExpiry(body?.expiry),
    frozen: Boolean(body?.frozen),
    network,
    tint: cardTint(body?.tint) === 'gold' ? 'gold' : 'navy',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
}

// --- Main handler -----------------------------------------------------------
// Exported for the backend validation tests.
export { parseTransferDetails, isMissingTransferSchemaError, memberPayload, memberCreatePayload }

export default async function handler(request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: JSON_HEADERS })
  }

  const route = getRoute(request)
  const method = request.method
  const body = method === 'POST' || method === 'PUT' || method === 'PATCH' ? await readJson(request) : {}

  // Public routes
  if (route === 'content' && method === 'GET') return handleContent(request, body)
  if (route === 'members/track' && method === 'POST') {
    const result = await trackMember(body)
    return result.error ?? result.response
  }
  if (route === 'crypto/settings' && method === 'GET') {
    const result = await handleCryptoSettingsGet()
    return result.error ?? result.response
  }
  if (route === 'cards/settings' && method === 'GET') {
    const result = await handleCardSettingsGet()
    return result.error ?? result.response
  }
  if (route === 'deposits/settings' && method === 'GET') {
    const result = await handleDepositSettingsGet()
    return result.error ?? result.response
  }
  if (route === 'payments/settings' && method === 'GET') {
    const result = await handlePaymentSettingsGet()
    return result.error ?? result.response
  }
  if (route === 'members/cards' && method === 'GET') {
    const email = String(new URL(request.url).searchParams.get('email') ?? '').trim().toLowerCase()
    const result = await handleMemberCards(email)
    return result.error ?? result.response
  }
  if (route === 'members/cards' && method === 'POST') {
    const result = await handleMemberCardApply(body)
    return result.error ?? result.response
  }
  if (/^members\/cards\/[^/]+$/.test(route) && (method === 'PUT' || method === 'PATCH')) {
    const id = route.split('/')[2]
    const result = await handleMemberCardUpdate(id, body)
    return result.error ?? result.response
  }
  if (route === 'members/investments' && method === 'GET') {
    const email = String(new URL(request.url).searchParams.get('email') ?? '').trim().toLowerCase()
    const result = await handleMemberInvestments(email)
    return result.error ?? result.response
  }
  if (route === 'members/crypto/send' && method === 'POST') {
    const result = await handleMemberCryptoSend(body)
    return result.error ?? result.response
  }
  if (route === 'members/crypto/trade' && method === 'POST') {
    const result = await handleMemberCryptoTrade(body)
    return result.error ?? result.response
  }
  if (route === 'members/deposit' && method === 'POST') {
    const result = await handleMemberDeposit(body)
    return result.error ?? result.response
  }
  if (route === 'members/payment' && method === 'POST') {
    const result = await handleMemberPayment(body)
    return result.error ?? result.response
  }
  if (route === 'members/status' && method === 'GET') {
    const email = String(new URL(request.url).searchParams.get('email') ?? '').trim().toLowerCase()
    const result = await handleMemberStatus(email)
    return result.error ?? result.response
  }
  if (route === 'members/transactions' && method === 'GET') {
    const email = String(new URL(request.url).searchParams.get('email') ?? '').trim().toLowerCase()
    const result = await handleMemberTransactions(email)
    return result.error ?? result.response
  }
  if (route === 'members/register' && method === 'POST') {
    const result = await handleRegister(body)
    return result.error ?? result.response
  }
  if (route === 'members/login' && method === 'POST') {
    const result = await handleLogin(body)
    return result.error ?? result.response
  }
  if (route === 'investment-plans' && method === 'GET') {
    const result = await handleInvestmentPlans()
    return result.error ?? result.response
  }

  // Auth routes
  if (route === 'login' && method === 'POST') {
    const result = await adminLogin(request, body)
    return result.response
  }
  if (route === 'logout' && method === 'POST') {
    return json(200, { ok: true }, { 'Set-Cookie': clearCookie() })
  }
  if (route === 'session' && method === 'GET') {
    const session = getSession(request)
    return json(200, session ? { email: session.email, isAdmin: true } : { isAdmin: false })
  }

  // Everything below requires admin.
  const auth = requireAdmin(request)
  if (!auth.ok) return json(auth.status, { error: auth.error })

  // site_content admin write
  if (route === 'content' && method === 'PUT') return handleContent(request, body)

  if (route === 'crypto-settings' && method === 'GET') {
    const result = await handleCryptoSettingsGet()
    return result.error ?? result.response
  }
  if (route === 'crypto-settings' && method === 'PUT') {
    const result = await handleCryptoSettingsPut(body)
    return result.error ?? result.response
  }

  if (route === 'card-settings' && method === 'GET') {
    const result = await handleCardSettingsGet()
    return result.error ?? result.response
  }
  if (route === 'card-settings' && method === 'PUT') {
    const result = await handleCardSettingsPut(body)
    return result.error ?? result.response
  }

  if (route === 'deposit-settings' && method === 'GET') {
    const result = await handleDepositSettingsGet()
    return result.error ?? result.response
  }
  if (route === 'deposit-settings' && method === 'PUT') {
    const result = await handleDepositSettingsPut(body)
    return result.error ?? result.response
  }

  if (route === 'payment-settings' && method === 'GET') {
    const result = await handlePaymentSettingsGet()
    return result.error ?? result.response
  }
  if (route === 'payment-settings' && method === 'PUT') {
    const result = await handlePaymentSettingsPut(body)
    return result.error ?? result.response
  }

  const segments = route.split('/').filter(Boolean)
  const resource = segments[0]
  const id = segments[1] ?? null

  if (resource === 'products') {
    if (method === 'GET' && !id) {
      const result = await list('products', productRow, 'sort_order')
      return result.error ?? result.response
    }
    if (method === 'POST' && !id) {
      const result = await create('products', productPayload(body))
      return result.error ?? result.response
    }
    if (method === 'PUT' && id) {
      const result = await update('products', id, productPayload(body))
      return result.error ?? result.response
    }
    if (method === 'DELETE' && id) {
      const result = await remove('products', id)
      return result.error ?? result.response
    }
  }

  if (resource === 'rates') {
    if (method === 'GET' && !id) {
      const result = await list('rates', rateRow, 'sort_order')
      return result.error ?? result.response
    }
    if (method === 'POST' && !id) {
      const result = await create('rates', ratePayload(body))
      return result.error ?? result.response
    }
    if (method === 'PUT' && id) {
      const result = await update('rates', id, ratePayload(body))
      return result.error ?? result.response
    }
    if (method === 'DELETE' && id) {
      const result = await remove('rates', id)
      return result.error ?? result.response
    }
  }

  if (resource === 'rate-rows') {
    if (method === 'GET' && !id) {
      const result = await list('rate_rows', rateTableRow, 'sort_order')
      return result.error ?? result.response
    }
    if (method === 'POST' && !id) {
      const result = await create('rate_rows', rateTablePayload(body))
      return result.error ?? result.response
    }
    if (method === 'PUT' && id) {
      const result = await update('rate_rows', id, rateTablePayload(body))
      return result.error ?? result.response
    }
    if (method === 'DELETE' && id) {
      const result = await remove('rate_rows', id)
      return result.error ?? result.response
    }
  }

  if (resource === 'members') {
    if (method === 'GET' && !id) {
      const result = await list('members', memberRow, 'created_at')
      return result.error ?? result.response
    }
    if (method === 'POST' && !id) {
      const result = await create('members', { ...memberCreatePayload(body), signed_in_at: new Date().toISOString() })
      return result.error ?? result.response
    }
    if (method === 'PUT' && id) {
      const result = await update('members', id, memberPayload(body))
      return result.error ?? result.response
    }
    if (method === 'DELETE' && id) {
      const result = await remove('members', id)
      return result.error ?? result.response
    }
  }

  if (resource === 'investments') {
    if (method === 'GET' && !id) {
      const result = await list('investments', investmentRow, 'created_at')
      return result.error ?? result.response
    }
    if (method === 'POST' && !id) {
      const result = await create('investments', investmentPayload(body))
      return result.error ?? result.response
    }
    if (method === 'PUT' && id) {
      const result = await update('investments', id, investmentPayload(body))
      return result.error ?? result.response
    }
    if (method === 'DELETE' && id) {
      const result = await remove('investments', id)
      return result.error ?? result.response
    }
  }

  if (resource === 'transactions') {
    if (method === 'GET' && !id) {
      const result = await list('transactions', transactionRow, 'datetime')
      return result.error ?? result.response
    }
    if (method === 'POST' && !id) {
      const result = await createTransaction(transactionPayload(body))
      if (!result.error && result.response?.status === 200) {
        const created = await result.response.clone().json().catch(() => null)
        if (created && String(created.status ?? '').toLowerCase() === 'successful') {
          await maybeNotifySettlement(created, { action: 'create' })
        }
      }
      return result.error ?? result.response
    }
    if (method === 'PUT' && id) {
      let previousStatus = null
      try {
        const { data: before } = await supabase.from('transactions').select('status').eq('id', id).maybeSingle()
        previousStatus = before?.status ?? null
      } catch {}
      const result = await updateTransaction(id, transactionPayload(body))
      if (!result.error && result.response?.status === 200) {
        const updated = await result.response.clone().json().catch(() => null)
        if (updated) {
          await maybeNotifySettlement(updated, { previousStatus, action: 'status_transition' })
        }
      }
      return result.error ?? result.response
    }
    if (method === 'DELETE' && id) {
      const result = await remove('transactions', id)
      return result.error ?? result.response
    }
  }

  if (resource === 'cards') {
    if (method === 'GET' && !id) {
      const result = await list('cards', cardRow, 'created_at')
      return result.error ?? result.response
    }
    if (method === 'POST' && !id) {
      const result = await create('cards', cardCreatePayload(body))
      return result.error ?? result.response
    }
    if (method === 'PUT' && id) {
      const result = await update('cards', id, cardUpdatePayload(body))
      return result.error ?? result.response
    }
    if (method === 'DELETE' && id) {
      const result = await remove('cards', id)
      return result.error ?? result.response
    }
  }

  return json(404, { error: 'Not found.' })
}

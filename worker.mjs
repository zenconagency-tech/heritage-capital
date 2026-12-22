// Heritage Capital — Cloudflare Worker
//
// Single entry point for the deployed site:
//   * serves the built static assets (with SPA fallback + security headers)
//   * handles the contact form (Resend) and the admin/content API (Supabase)
//
// Auth/authorization mirrors the Vault Bank backend: env-configured admin
// credentials + a signed, HTTP-only session cookie, with a requireAdmin gate on
// every management route.

import { createClient } from '@supabase/supabase-js'
import { notifyTransactionSettled, normalizeTransaction } from './server/transactionAlerts.mjs'

const COOKIE_NAME = 'hc_admin_session'
const SESSION_MAX_AGE = 60 * 60 * 8 // 8 hours

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  // CSP allows common live-chat widgets (LenoChat/Tawk/Crisp/etc.) when configured via env.
  // frame-ancestors remains 'none' to prevent clickjacking of this site.
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline' https:; font-src 'self' data: https:; connect-src 'self' https: wss:; frame-src https:; base-uri 'self'; form-action 'self' 'mailto:'; frame-ancestors 'none'; object-src 'none'",
}

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Credentials': 'true',
}

const json = (status, body, extraHeaders = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...SECURITY_HEADERS, ...extraHeaders },
  })

// --- Base64url + HMAC session helpers (Web Crypto) --------------------------
function base64UrlEncode(bytes) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlDecode(value) {
  const base64 = String(value).replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

async function hmacSign(value, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value))
  return base64UrlEncode(new Uint8Array(signature))
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

// --- Password hashing (PBKDF2 via Web Crypto, works in Workers and Node) -----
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

async function encodeToken(payload, secret) {
  const body = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)))
  return `${body}.${await hmacSign(body, secret)}`
}

async function decodeToken(token, secret) {
  if (!token || !secret) return null
  const parts = String(token).split('.')
  if (parts.length !== 2) return null
  const [body, signature] = parts
  if (!(await safeEqual(await hmacSign(body, secret), signature))) return null
  try {
    const payload = JSON.parse(base64UrlDecode(body))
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

async function getSession(request, secret) {
  const cookies = parseCookies(request)
  const payload = await decodeToken(cookies[COOKIE_NAME], secret)
  if (!payload) return null
  return { email: payload.email, isAdmin: true }
}

async function requireAdmin(request, env) {
  const session = await getSession(request, env.SESSION_SECRET)
  if (!session) return { ok: false, response: json(401, { error: 'Unauthorized' }) }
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

// --- Supabase ---------------------------------------------------------------
function getSupabase(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) return null
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function requireBackend(supabase) {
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

// --- Contact form (Resend) --------------------------------------------------
const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const trim = (value, max) => String(value ?? '').trim().slice(0, max)

async function handleContact(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEADERS })
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed.' })

  const payload = await readJson(request)
  if (payload && typeof payload.company === 'string' && payload.company.trim() !== '') {
    return json(200, { ok: true })
  }

  const name = trim(payload?.name, 120)
  const email = trim(payload?.email, 160)
  const topic = trim(payload?.topic, 60)
  const message = trim(payload?.message, 5000)

  if (name.length < 2) return json(400, { error: 'Please enter your name.' })
  if (!isEmail(email)) return json(400, { error: 'Please enter a valid email address.' })
  if (message.length < 10) return json(400, { error: 'Please include a short message (10+ characters).' })

  const apiKey = env.RESEND_API_KEY
  const to = env.CONTACT_TO_EMAIL
  const from = env.CONTACT_FROM_EMAIL
  if (!apiKey || !to || !from) {
    return json(503, { error: 'The contact form is not configured yet. Please email us directly.' })
  }

  const subject = `New Heritage Capital enquiry${topic ? `: ${topic}` : ''}`
  const html = `
    <h2>New contact form submission</h2>
    <p><strong>Name:</strong> ${escapeHtml(name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(email)}</p>
    <p><strong>Topic:</strong> ${escapeHtml(topic || 'General')}</p>
    <p><strong>Message:</strong></p>
    <p>${escapeHtml(message).replace(/\n/g, '<br />')}</p>
  `

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to,
        reply_to: email,
        subject,
        html,
        text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic || 'General'}\n\n${message}`,
      }),
    })
    if (!response.ok) {
      console.error('[contact] Resend error', response.status)
      return json(502, { error: 'We could not send your message right now. Please try again shortly.' })
    }
    return json(200, { ok: true })
  } catch (error) {
    console.error('[contact] request failed', error)
    return json(502, { error: 'We could not send your message right now. Please try again shortly.' })
  }
}

// --- Response mappers -------------------------------------------------------
const contentRow = (row) => ({
  phone: row.phone,
  phoneHref: row.phone_href,
  email: row.email,
  address: row.address,
  hours: row.hours,
  routing: row.routing,
})

const productRow = (row) => ({
  id: row.id,
  kind: row.kind,
  title: row.title,
  description: row.description,
  icon: row.icon,
  details: Array.isArray(row.details) ? row.details : [],
  to: row.to_path,
  cta: row.cta ?? '',
  sortOrder: row.sort_order,
})

const rateRow = (row) => ({
  id: row.id,
  rate: row.rate,
  label: row.label,
  product: row.product,
  type: row.type,
  note: row.note ?? '',
  featured: Boolean(row.featured),
  sortOrder: row.sort_order,
})

const rateTableRow = (row) => ({
  id: row.id,
  product: row.product,
  rate: row.rate,
  term: row.term,
  type: row.type,
  sortOrder: row.sort_order,
})

const memberRow = (row) => ({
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
})

const investmentRow = (row) => ({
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
})

const cryptoSettingsRow = (row) => ({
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
})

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

const cardRow = (row) => ({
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
})

const cardSettingsRow = (row) => ({
  cardsEnabled: row.cards_enabled !== false,
  issuanceFeeUsd: Number(row.issuance_fee_usd ?? 25),
  issuanceNote: row.issuance_note ?? defaultCardSettings.issuanceNote,
})

const defaultCardSettings = {
  cardsEnabled: true,
  issuanceFeeUsd: 25,
  issuanceNote: 'Card issuance fees are debited from your available account balance.',
}

const transactionRow = (row) => ({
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
})

const planRow = (row) => ({
  id: row.id,
  name: row.name,
  minAmount: Number(row.min_amount ?? 0),
  maxAmount: row.max_amount !== null && row.max_amount !== undefined ? Number(row.max_amount) : null,
  dailyRoi: Number(row.daily_roi ?? 0),
  durationDays: row.duration_days,
  features: Array.isArray(row.features) ? row.features.map(String) : [],
})

// --- Public content ---------------------------------------------------------
async function handleContentGet(supabase) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured

  const [content, products, rates, rateRows] = await Promise.all([
    supabase.from('site_content').select('*').eq('id', 1).maybeSingle(),
    supabase.from('products').select('*').order('kind').order('sort_order'),
    supabase.from('rates').select('*').order('sort_order'),
    supabase.from('rate_rows').select('*').order('sort_order'),
  ])

  if (content.error) return json(500, { error: 'Failed to load site content.' })

  return json(200, {
    content: content.data ? contentRow(content.data) : null,
    products: (products.data ?? []).map(productRow),
    rates: (rates.data ?? []).map(rateRow),
    rateRows: (rateRows.data ?? []).map(rateTableRow),
  })
}

async function handleContentPut(request, supabase, body) {
  const notConfigured = requireBackend(supabase)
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

async function trackMember(supabase, body) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured

  const email = String(body?.email ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: 'Invalid email.' })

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
  return json(200, { ok: true })
}

// --- Member investments (public read for the dashboard) ----------------------
async function handleMemberInvestments(supabase, email) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const { data, error } = await supabase
    .from('investments')
    .select('*')
    .eq('member_email', email)
    .order('created_at')
  if (error) return json(500, { error: error.message })
  return json(200, { investments: (data ?? []).map(investmentRow) })
}

async function loadCryptoSettings(supabase) {
  const { data, error } = await supabase.from('crypto_settings').select('*').eq('id', 1).maybeSingle()
  if (error) return { error }
  return { settings: data ? cryptoSettingsRow(data) : defaultCryptoSettings }
}

async function handleCryptoSettingsGet(supabase) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const result = await loadCryptoSettings(supabase)
  if (result.error) return json(500, { error: result.error.message })
  return json(200, { settings: result.settings })
}

async function handleCryptoSettingsPut(supabase, body) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const minSendUsd = Number(body?.minSendUsd)
  const minTradeUsd = Number(body?.minTradeUsd)
  const maxTradeUsd = Number(body?.maxTradeUsd)
  const cardFeePercent = Number(body?.cardFeePercent)
  if (!Number.isFinite(minSendUsd) || minSendUsd < 0) {
    return json(400, { error: 'Minimum send amount must be zero or greater.' })
  }
  if (!Number.isFinite(minTradeUsd) || minTradeUsd <= 0) {
    return json(400, { error: 'Minimum trade amount must be greater than zero.' })
  }
  if (!Number.isFinite(maxTradeUsd) || maxTradeUsd < minTradeUsd) {
    return json(400, { error: 'Maximum trade amount must be at least the minimum.' })
  }
  if (!Number.isFinite(cardFeePercent) || cardFeePercent < 0 || cardFeePercent > 15) {
    return json(400, { error: 'Card fee must be between 0% and 15%.' })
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
      confirmation_note: trim(body?.confirmationNote, 240),
      trade_confirmation_note: trim(body?.tradeConfirmationNote, 240),
      updated_at: new Date().toISOString(),
    })
    .select()
    .maybeSingle()
  if (error) {
    return json(400, { error: isConversionSchemaError(error.message) ? conversionSchemaMessage : error.message })
  }
  return json(200, { settings: cryptoSettingsRow(data ?? {}) })
}

const isConversionSchemaError = (message) =>
  /price_usd|affects_balance|funding_source|buy_enabled|sell_enabled|allow_balance_funding|allow_card_funding|min_trade_usd|max_trade_usd|card_fee_percent|trade_confirmation_note|schema cache|does not exist/i.test(message ?? '')

const conversionSchemaMessage = 'Crypto conversion schema is missing. Run supabase/crypto-conversion-migration.sql in the Supabase SQL editor, then retry.'

const CRYPTO_ADDRESS = /^[A-Za-z0-9:_-]{12,128}$/
const roundUnits = (value) => Math.round(value * 1e8) / 1e8
const roundUsd = (value) => Math.round(value * 100) / 100

async function handleMemberCryptoSend(supabase, body, env = {}, ctx = null) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured

  const email = String(body?.email ?? '').trim().toLowerCase()
  const investmentId = String(body?.investmentId ?? '').trim()
  const address = String(body?.address ?? '').trim()
  const memo = trim(body?.memo, 120)
  const amountUnits = Number(body?.amountUnits)

  if (!isEmail(email)) return json(400, { error: 'A valid member email is required.' })
  if (!investmentId) return json(400, { error: 'Select a crypto asset to send.' })
  if (!CRYPTO_ADDRESS.test(address)) {
    return json(400, { error: 'Enter a valid destination wallet address.' })
  }
  if (!Number.isFinite(amountUnits) || amountUnits <= 0) {
    return json(400, { error: 'Enter an amount greater than zero.' })
  }

  const restrictions = await loadMemberRestrictions(supabase, email)
  if (restrictions.suspended) return json(403, { error: 'Account suspended.' })
  if (restrictions.irsHold) return json(403, { error: 'Withdrawals are paused while an IRS hold is active.' })

  const { data: holding, error: holdingError } = await supabase
    .from('investments')
    .select('*')
    .eq('id', investmentId)
    .eq('member_email', email)
    .maybeSingle()
  if (holdingError) return json(500, { error: holdingError.message })
  if (!holding) return json(404, { error: 'Crypto holding not found.' })

  const units = Number(holding.units ?? 0)
  if (units <= 0) return json(400, { error: 'This holding has no available balance.' })
  if (amountUnits > units) return json(400, { error: 'Amount exceeds your available balance.' })

  const settingsResult = await loadCryptoSettings(supabase)
  if (settingsResult.error) return json(500, { error: settingsResult.error.message })
  const settings = settingsResult.settings
  if (!settings.sendEnabled) return json(403, { error: 'Crypto sends are currently paused.' })

  const valueUsd = roundUsd((Number(holding.cost_basis_usd ?? 0) / units) * amountUnits)
  if (settings.minSendUsd > 0 && valueUsd < settings.minSendUsd) {
    return json(400, { error: `The minimum crypto send is $${settings.minSendUsd.toFixed(2)}.` })
  }

  const nextUnits = roundUnits(Math.max(0, units - amountUnits))
  const nextValue = nextUnits === 0 ? 0 : roundUsd(Math.max(0, Number(holding.cost_basis_usd ?? 0) - valueUsd))

  const { data: updated, error: updateError } = await supabase
    .from('investments')
    .update({ units: nextUnits, cost_basis_usd: nextValue, updated_at: new Date().toISOString() })
    .eq('id', holding.id)
    .select()
    .maybeSingle()
  if (updateError) return json(400, { error: updateError.message })
  if (!updated) return json(404, { error: 'Crypto holding not found.' })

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
      return json(400, { error: transactionError.message })
    }
  }

  const settledTransaction = sentTransaction ? transactionRow(sentTransaction) : null
  if (settledTransaction) {
    notifyTransactionSettled({
      env,
      waitUntil: waitUntilOf(ctx),
      transaction: normalizeTransaction(settledTransaction),
      member: await resolveAlertMember(supabase, email),
      brand: brandForEnv(env),
      action: 'create',
    })
  }

  return json(200, {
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
  })
}

const holdingPrice = (holding) => {
  const explicit = Number(holding.price_usd ?? 0)
  if (explicit > 0) return explicit
  const units = Number(holding.units ?? 0)
  return units > 0 ? Number(holding.cost_basis_usd ?? 0) / units : 0
}

async function handleMemberCryptoTrade(supabase, body, env = {}, ctx = null) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured

  const email = String(body?.email ?? '').trim().toLowerCase()
  const investmentId = String(body?.investmentId ?? '').trim()
  const side = body?.side === 'sell' ? 'sell' : body?.side === 'buy' ? 'buy' : ''
  const fundingSource = body?.fundingSource === 'card' ? 'card' : 'balance'
  const amountUsd = Number(body?.amountUsd)
  const cardLast4 = String(body?.cardLast4 ?? '').trim()
  const cardBrand = String(body?.cardBrand ?? '').trim().slice(0, 24)

  if (!isEmail(email)) return json(400, { error: 'A valid member email is required.' })
  if (!investmentId) return json(400, { error: 'Select a crypto asset.' })
  if (!side) return json(400, { error: 'Select buy or sell.' })
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
    return json(400, { error: 'Enter an amount greater than zero.' })
  }
  if (side === 'buy' && fundingSource === 'card' && !/^\d{4}$/.test(cardLast4)) {
    return json(400, { error: 'Select a valid card ending in four digits.' })
  }

  const restrictions = await loadMemberRestrictions(supabase, email)
  if (restrictions.suspended) return json(403, { error: 'Account suspended.' })
  if (side === 'sell' && restrictions.irsHold) {
    return json(403, { error: 'Sales are paused while an IRS hold is active.' })
  }

  const settingsResult = await loadCryptoSettings(supabase)
  if (settingsResult.error) return json(500, { error: settingsResult.error.message })
  const settings = settingsResult.settings

  if (side === 'buy' && !settings.buyEnabled) return json(403, { error: 'Crypto purchases are currently paused.' })
  if (side === 'sell' && !settings.sellEnabled) return json(403, { error: 'Crypto sales are currently paused.' })
  if (side === 'buy' && fundingSource === 'balance' && !settings.allowBalanceFunding) {
    return json(403, { error: 'Account balance funding is currently unavailable.' })
  }
  if (side === 'buy' && fundingSource === 'card' && !settings.allowCardFunding) {
    return json(403, { error: 'Card funding is currently unavailable.' })
  }
  if (amountUsd < settings.minTradeUsd) {
    return json(400, { error: `The minimum crypto trade is $${settings.minTradeUsd.toFixed(2)}.` })
  }
  if (settings.maxTradeUsd > 0 && amountUsd > settings.maxTradeUsd) {
    return json(400, { error: `The maximum crypto trade is $${settings.maxTradeUsd.toFixed(2)}.` })
  }

  const { data: holding, error: holdingError } = await supabase
    .from('investments')
    .select('*')
    .eq('id', investmentId)
    .eq('member_email', email)
    .maybeSingle()
  if (holdingError) return json(500, { error: holdingError.message })
  if (!holding) return json(404, { error: 'Crypto holding not found.' })

  const units = Number(holding.units ?? 0)
  const currentValue = Number(holding.cost_basis_usd ?? 0)
  const price = holdingPrice(holding)
  if (!Number.isFinite(price) || price <= 0) {
    return json(400, { error: 'A current price is not configured for this asset.' })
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
      const balance = await handleMemberBalance(supabase, email)
      if (balance === null) return json(500, { error: 'Could not load your account balance.' })
      if (total > balance) return json(400, { error: 'Insufficient account balance for this purchase.' })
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
      return json(400, { error: 'Amount exceeds the value of this holding.' })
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
  if (updateError) return json(400, { error: updateError.message })
  if (!updated) return json(404, { error: 'Crypto holding not found.' })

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
    return json(400, {
      error: isConversionSchemaError(transactionError.message) ? conversionSchemaMessage : transactionError.message,
    })
  }

  const settledTransaction = transaction ? transactionRow(transaction) : null
  if (settledTransaction) {
    notifyTransactionSettled({
      env,
      waitUntil: waitUntilOf(ctx),
      transaction: normalizeTransaction(settledTransaction),
      member: await resolveAlertMember(supabase, email),
      brand: brandForEnv(env),
      action: 'create',
    })
  }

  return json(200, {
    ok: true,
    side,
    fundingSource: side === 'sell' ? 'balance' : fundingSource,
    fee: cardFee,
    total,
    investment: investmentRow(updated),
    transaction: settledTransaction,
    card: fundingSource === 'card' && side === 'buy' ? { brand: cardBrand, last4: cardLast4 } : null,
  })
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

async function loadCardSettings(supabase) {
  const { data, error } = await supabase.from('card_settings').select('*').eq('id', 1).maybeSingle()
  if (error) return { error }
  return { settings: data ? cardSettingsRow(data) : defaultCardSettings }
}

async function handleCardSettingsGet(supabase) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const result = await loadCardSettings(supabase)
  if (result.error) {
    const missing = isCardSchemaError(result.error.message)
    return json(missing ? 503 : 500, { error: missing ? cardSchemaMessage : result.error.message })
  }
  return json(200, { settings: result.settings })
}

async function handleCardSettingsPut(supabase, body) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const issuanceFeeUsd = Number(body?.issuanceFeeUsd)
  if (!Number.isFinite(issuanceFeeUsd) || issuanceFeeUsd < 0) {
    return json(400, { error: 'Card issuance price must be zero or greater.' })
  }
  const { data, error } = await supabase
    .from('card_settings')
    .upsert({
      id: 1,
      cards_enabled: body?.cardsEnabled !== false,
      issuance_fee_usd: roundUsd(issuanceFeeUsd),
      issuance_note: trim(body?.issuanceNote, 240),
      updated_at: new Date().toISOString(),
    })
    .select()
    .maybeSingle()
  if (error) {
    const missing = isCardSchemaError(error.message)
    return json(missing ? 503 : 400, { error: missing ? cardSchemaMessage : error.message })
  }
  return json(200, { settings: cardSettingsRow(data ?? {}) })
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

async function loadDepositSettings(supabase) {
  const { data, error } = await supabase.from('deposit_settings').select('*').eq('id', 1).maybeSingle()
  if (error) return { error }
  return { settings: data ? depositSettingsRow(data) : defaultDepositSettings }
}

async function handleDepositSettingsGet(supabase) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const result = await loadDepositSettings(supabase)
  if (result.error) {
    const missing = isDepositSchemaError(result.error.message)
    return json(missing ? 503 : 500, { error: missing ? depositSchemaMessage : result.error.message })
  }
  return json(200, { settings: result.settings })
}

async function handleDepositSettingsPut(supabase, body) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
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
    return json(missing ? 503 : 400, { error: missing ? depositSchemaMessage : error.message })
  }
  return json(200, { settings: data ? depositSettingsRow(data) : defaultDepositSettings })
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

async function loadPaymentSettings(supabase) {
  const { data, error } = await supabase.from('payment_settings').select('*').eq('id', 1).maybeSingle()
  if (error) return { error }
  return { settings: data ? paymentSettingsRow(data) : defaultPaymentSettings }
}

async function handlePaymentSettingsGet(supabase) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const result = await loadPaymentSettings(supabase)
  if (result.error) {
    const missing = isPaymentSchemaError(result.error.message)
    return json(missing ? 503 : 500, { error: missing ? paymentSchemaMessage : result.error.message })
  }
  return json(200, { settings: result.settings })
}

async function handlePaymentSettingsPut(supabase, body) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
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
    return json(missing ? 503 : 400, { error: missing ? paymentSchemaMessage : error.message })
  }
  return json(200, { settings: data ? paymentSettingsRow(data) : defaultPaymentSettings })
}

async function handleMemberCards(supabase, email) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  if (!isEmail(email)) return json(200, { cards: [] })
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('member_email', email)
    .order('created_at', { ascending: true })
  if (error) {
    const missing = isCardSchemaError(error.message)
    return json(missing ? 503 : 500, { error: missing ? cardSchemaMessage : error.message })
  }
  return json(200, { cards: (data ?? []).map(cardRow) })
}

async function handleMemberCardApply(supabase, body, env = {}, ctx = null) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured

  const email = String(body?.email ?? '').trim().toLowerCase()
  const label = trim(body?.label, 60) || 'Virtual card'
  const network = cardNetwork(body?.network)
  if (!isEmail(email)) return json(400, { error: 'A valid member email is required.' })

  const restrictions = await loadMemberRestrictions(supabase, email)
  if (restrictions.suspended) return json(403, { error: 'Account suspended.' })
  if (restrictions.irsHold) return json(403, { error: 'Card applications are paused while an IRS hold is active.' })

  const settingsResult = await loadCardSettings(supabase)
  if (settingsResult.error) {
    const missing = isCardSchemaError(settingsResult.error.message)
    return json(missing ? 503 : 500, { error: missing ? cardSchemaMessage : settingsResult.error.message })
  }
  const settings = settingsResult.settings
  if (!settings.cardsEnabled) return json(403, { error: 'Card applications are currently paused.' })

  const { data: member, error: memberError } = await supabase
    .from('members')
    .select('name')
    .eq('email', email)
    .maybeSingle()
  if (memberError) return json(500, { error: memberError.message })

  const fee = roundUsd(settings.issuanceFeeUsd)
  const balance = await handleMemberBalance(supabase, email)
  if (balance === null) return json(500, { error: 'Could not load your account balance.' })
  if (fee > balance + 0.005) {
    return json(400, {
      error: `Insufficient balance. This card costs $${fee.toFixed(2)} and your available balance is $${balance.toFixed(2)}.`,
    })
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
    return json(missing ? 503 : 400, { error: missing ? cardSchemaMessage : cardError.message })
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
      return json(400, { error: transactionError.message })
    }
    transaction = inserted
  }

  const settledTransaction = transaction ? transactionRow(transaction) : null
  if (settledTransaction) {
    notifyTransactionSettled({
      env,
      waitUntil: waitUntilOf(ctx),
      transaction: normalizeTransaction(settledTransaction),
      member: await resolveAlertMember(supabase, email),
      brand: brandForEnv(env),
      action: 'create',
    })
  }

  return json(200, {
    ok: true,
    card: cardRow(card),
    fee,
    balance: roundUsd(Math.max(0, balance - fee)),
    transaction: settledTransaction,
  })
}

async function handleMemberCardUpdate(supabase, id, body) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const email = String(body?.email ?? '').trim().toLowerCase()
  if (!isEmail(email)) return json(400, { error: 'A valid member email is required.' })
  if (!body || body.frozen === undefined) return json(400, { error: 'Choose whether to freeze the card.' })
  const { data, error } = await supabase
    .from('cards')
    .update({ frozen: Boolean(body.frozen), updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('member_email', email)
    .select()
    .maybeSingle()
  if (error) {
    const missing = isCardSchemaError(error.message)
    return json(missing ? 503 : 400, { error: missing ? cardSchemaMessage : error.message })
  }
  if (!data) return json(404, { error: 'Card not found.' })
  return json(200, { card: cardRow(data) })
}

// --- Member deposit (public write for the dashboard "Add money" flow) --------
// A deposit is a single successful credit transaction that affects the balance.
async function handleMemberDeposit(supabase, body, env = {}, ctx = null) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured

  const email = String(body?.email ?? '').trim().toLowerCase()
  const source = trim(body?.source, 80) || 'Bank transfer'
  const amountUsd = Number(body?.amountUsd)

  if (!isEmail(email)) return json(400, { error: 'A valid member email is required.' })
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
    return json(400, { error: 'Enter an amount greater than zero.' })
  }
  if (amountUsd > 250000) return json(400, { error: 'Single deposits are limited to $250,000.' })

  const restrictions = await loadMemberRestrictions(supabase, email)
  if (restrictions.suspended) return json(403, { error: 'Account suspended.' })

  const settingsResult = await loadDepositSettings(supabase)
  if (settingsResult.error) {
    const missing = isDepositSchemaError(settingsResult.error.message)
    return json(missing ? 503 : 500, { error: missing ? depositSchemaMessage : settingsResult.error.message })
  }
  if (!settingsResult.settings.depositsEnabled) {
    return json(403, { error: 'Deposits are currently paused.' })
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
  if (error) return json(400, { error: error.message })

  const settledTransaction = transaction ? transactionRow(transaction) : null
  if (settledTransaction) {
    notifyTransactionSettled({
      env,
      waitUntil: waitUntilOf(ctx),
      transaction: normalizeTransaction(settledTransaction),
      member: await resolveAlertMember(supabase, email),
      brand: brandForEnv(env),
      action: 'create',
    })
  }

  const balance = await handleMemberBalance(supabase, email)
  return json(200, {
    ok: true,
    transaction: settledTransaction,
    balance: balance ?? 0,
  })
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
async function handleMemberPayment(supabase, body, env = {}, ctx = null) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured

  const email = String(body?.email ?? '').trim().toLowerCase()
  const name = trim(body?.name, 120)
  const category = trim(body?.category, 40) || 'Transfer'
  const amountUsd = Number(body?.amountUsd)

  if (!isEmail(email)) return json(400, { error: 'A valid member email is required.' })
  if (!name) return json(400, { error: 'Enter a recipient or payee.' })
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
    return json(400, { error: 'Enter an amount greater than zero.' })
  }

  const transferResult = parseTransferDetails(body)
  if (transferResult.error) return json(400, { error: transferResult.error })
  const transferDetails = transferResult.details

  const settingsResult = await loadPaymentSettings(supabase)
  if (settingsResult.error) {
    const missing = isPaymentSchemaError(settingsResult.error.message)
    return json(missing ? 503 : 500, { error: missing ? paymentSchemaMessage : settingsResult.error.message })
  }
  if (!settingsResult.settings.paymentsEnabled) {
    return json(403, { error: 'Payments are currently paused.' })
  }

  const restrictions = await loadMemberRestrictions(supabase, email)
  if (restrictions.suspended) return json(403, { error: 'Account suspended.' })
  if (restrictions.irsHold) return json(403, { error: 'Withdrawals are paused while an IRS hold is active.' })

  const balance = await handleMemberBalance(supabase, email)
  if (balance === null) return json(500, { error: 'Could not load your account balance.' })
  if (amountUsd > balance + 0.005) {
    return json(400, { error: 'Insufficient account balance for this payment.' })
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

  if (error) return json(400, { error: error.message })

  const settledTransaction = transaction ? transactionRow(transaction) : null
  if (settledTransaction) {
    notifyTransactionSettled({
      env,
      waitUntil: waitUntilOf(ctx),
      transaction: normalizeTransaction(settledTransaction),
      member: await resolveAlertMember(supabase, email),
      brand: brandForEnv(env),
      action: 'create',
    })
  }

  return json(200, {
    ok: true,
    transaction: settledTransaction,
    balance: roundUsd(Math.max(0, balance - amountUsd)),
  })
}

// --- Member status (public read for the dashboard) ---------------------------
// Balance is derived from the member's successful transaction records written
// by the admin. There is no separately stored balance, so each admin credit or
// debit is a single atomic insert and the total can never drift out of sync.
async function handleMemberBalance(supabase, email) {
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
async function loadMemberRestrictions(supabase, email) {
  const { data, error } = await supabase
    .from('members')
    .select('suspended, irs_hold')
    .eq('email', email)
    .maybeSingle()
  if (error) return { suspended: false, irsHold: false }
  return { suspended: Boolean(data?.suspended), irsHold: Boolean(data?.irs_hold) }
}

async function handleMemberStatus(supabase, email) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  if (!email) {
    return json(200, {
      name: '',
      email: '',
      irsHold: false,
      suspended: false,
      status: 'pending',
      accountNumber: null,
      routingNumber: null,
      balance: 0,
    })
  }
  const { data, error } = await supabase
    .from('members')
    .select('name, email, irs_hold, suspended, status, account_number, routing_number')
    .eq('email', email)
    .maybeSingle()
  if (error) return json(500, { error: error.message })
  const balance = await handleMemberBalance(supabase, email)
  return json(200, {
    name: data?.name ?? '',
    email: data?.email ?? email,
    irsHold: Boolean(data?.irs_hold),
    suspended: Boolean(data?.suspended),
    status: data?.status ?? 'pending',
    accountNumber: data?.account_number ?? null,
    routingNumber: data?.routing_number ?? null,
    balance: balance ?? 0,
  })
}

// --- Member transactions (public read for the dashboard) ---------------------
async function handleMemberTransactions(supabase, email) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  if (!email) return json(200, { transactions: [] })
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('member_email', email)
    .order('datetime', { ascending: false })
  if (error) return json(500, { error: error.message })
  return json(200, { transactions: (data ?? []).map(transactionRow) })
}

// --- Registration / login ---------------------------------------------------
async function handleRegister(supabase, body) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured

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

  if (name.length < 2) return json(400, { error: 'Please enter your full name.' })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: 'Please enter a valid email address.' })
  if (phone && !/^[+()\d\s.-]{7,40}$/.test(phone)) return json(400, { error: 'Please enter a valid phone number.' })
  if (address.length < 8) return json(400, { error: 'Please enter your residential address.' })
  if (!idDocumentData.startsWith('data:') || !idDocumentName) return json(400, { error: 'Please upload a valid ID card.' })
  if (!proofOfAddressData.startsWith('data:') || !proofOfAddressName) return json(400, { error: 'Please upload proof of address (utility/phone bill).' })
  if (idDocumentData.length > 2_800_000 || proofOfAddressData.length > 2_800_000) return json(400, { error: 'Uploaded files are too large. Please use files under 2MB.' })
  if (password.length < 6) return json(400, { error: 'Password must be at least 6 characters.' })

  const { data: existing } = await supabase.from('members').select('id').eq('email', email).maybeSingle()
  if (existing) return json(409, { error: 'An account with this email already exists.' })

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
  if (error) return json(500, { error: error.message })
  return json(200, { ok: true })
}

async function handleLogin(supabase, body) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured

  const email = String(body?.email ?? '').trim().toLowerCase()
  const password = String(body?.password ?? '')

  const { data: member } = await supabase
    .from('members')
    .select('id, password_hash, status')
    .eq('email', email)
    .maybeSingle()

  if (!member || !(await verifyPassword(password, member.password_hash))) {
    return json(401, { error: 'Invalid email or password.' })
  }
  if (member.status === 'pending') {
    return json(403, { error: 'Your application is still pending review.' })
  }
  if (member.status === 'rejected') {
    return json(403, { error: 'Your application was rejected. Please contact support.' })
  }

  await supabase.from('members').update({ signed_in_at: new Date().toISOString() }).eq('id', member.id)
  return json(200, { ok: true, email })
}

// --- Investment plans (public read) ----------------------------------------
async function handleInvestmentPlans(supabase) {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const { data, error } = await supabase
    .from('investment_plans')
    .select('*')
    .eq('is_active', true)
    .order('min_amount')
  if (error) return json(500, { error: error.message })
  return json(200, { plans: (data ?? []).map(planRow) })
}

// --- Admin auth -------------------------------------------------------------
async function adminLogin(request, env, body) {
  const email = String(body?.email ?? '').trim().toLowerCase()
  const password = String(body?.password ?? '')

  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    return json(503, { error: 'Admin credentials are not configured.' })
  }
  if (email !== env.ADMIN_EMAIL.toLowerCase() || password !== env.ADMIN_PASSWORD) {
    return json(401, { error: 'Invalid admin credentials.' })
  }

  const token = await encodeToken({ email, exp: Date.now() + SESSION_MAX_AGE * 1000 }, env.SESSION_SECRET)
  return json(200, { email, isAdmin: true }, { 'Set-Cookie': sessionCookie(token, request) })
}

// --- Admin CRUD -------------------------------------------------------------
const list = async (supabase, table, mapper, orderBy) => {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const { data, error } = await supabase.from(table).select('*').order(orderBy)
  if (error) return json(500, { error: error.message })
  return json(200, (data ?? []).map(mapper))
}

const create = async (supabase, table, payload) => {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const { data, error } = await supabase.from(table).insert(payload).select()
  if (error) return json(400, { error: error.message })
  return json(200, (data ?? [])[0])
}

const update = async (supabase, table, id, payload) => {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const { data, error } = await supabase.from(table).update(payload).eq('id', id).select()
  if (error) return json(400, { error: error.message })
  return json(200, (data ?? [])[0])
}

const remove = async (supabase, table, id) => {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  const { error } = await supabase.from(table).delete().eq('id', id)
  if (error) return json(500, { error: error.message })
  return json(200, { success: true })
}

const productPayload = (body) => ({
  kind: String(body?.kind ?? 'services').trim(),
  title: String(body?.title ?? '').trim(),
  description: String(body?.description ?? '').trim(),
  icon: String(body?.icon ?? 'CircleDollarSign').trim(),
  details: Array.isArray(body?.details) ? body.details.map((d) => String(d)) : [],
  to_path: String(body?.to ?? '/contact').trim(),
  cta: String(body?.cta ?? '').trim(),
  sort_order: Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0,
  updated_at: new Date().toISOString(),
})

const ratePayload = (body) => ({
  rate: String(body?.rate ?? '').trim(),
  label: String(body?.label ?? '').trim(),
  product: String(body?.product ?? '').trim(),
  type: String(body?.type ?? '').trim(),
  note: String(body?.note ?? '').trim(),
  featured: Boolean(body?.featured),
  sort_order: Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0,
  updated_at: new Date().toISOString(),
})

const rateTablePayload = (body) => ({
  product: String(body?.product ?? '').trim(),
  rate: String(body?.rate ?? '').trim(),
  term: String(body?.term ?? '').trim(),
  type: String(body?.type ?? '').trim(),
  sort_order: Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0,
  updated_at: new Date().toISOString(),
})

function generateAccountNumber() {
  return String(Math.floor(100000000000 + Math.random() * 900000000000))
}

function generateRoutingNumber() {
  return '0210000' + String(Math.floor(10 + Math.random() * 90))
}

const memberStatus = (body) =>
  ['pending', 'approved', 'rejected'].includes(body?.status) ? body.status : undefined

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

const memberPayload = (body) => {
  const payload = {}
  if (body?.email !== undefined) payload.email = String(body.email).trim().toLowerCase()
  if (body?.name !== undefined) payload.name = String(body.name).trim()
  if (body?.phone !== undefined) payload.phone = String(body.phone).trim().slice(0, 40)
  if (body?.address !== undefined) payload.address = String(body.address).trim().slice(0, 240)
  applyKycDocument(payload, body, 'idDocumentData', 'id_document_data', 'idDocumentName', 'id_document_name')
  applyKycDocument(payload, body, 'proofOfAddressData', 'proof_of_address_data', 'proofOfAddressName', 'proof_of_address_name')
  if (body?.suspended !== undefined) payload.suspended = Boolean(body.suspended)
  if (body?.irsHold !== undefined) payload.irs_hold = Boolean(body.irsHold)
  const status = memberStatus(body)
  if (status) payload.status = status
  if (ACCOUNT_TYPES.includes(body?.accountType)) payload.account_type = body.accountType
  return payload
}

const memberCreatePayload = (body) => ({
  email: String(body?.email ?? '').trim().toLowerCase(),
  name: String(body?.name ?? '').trim(),
  phone: String(body?.phone ?? '').trim().slice(0, 40),
  ...memberPayload(body),
  status: memberStatus(body) ?? 'pending',
  account_type: ACCOUNT_TYPES.includes(body?.accountType) ? body.accountType : 'personal',
  account_number: generateAccountNumber(),
  routing_number: generateRoutingNumber(),
})

const investmentPayload = (body) => ({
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
})

const TRANSFER_DETAIL_COLUMNS = ['transfer_type', 'bank_name', 'routing_number', 'swift_code', 'intermediary_swift_code', 'account_number']

const stripTransferDetailColumns = (payload) => {
  const rest = { ...payload }
  for (const column of TRANSFER_DETAIL_COLUMNS) delete rest[column]
  return rest
}

const transactionPayload = (body) => {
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

const createTransaction = async (supabase, payload) => {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  let { data, error } = await supabase.from('transactions').insert(payload).select()
  if (error && isMissingTransferSchemaError(error.message)) {
    ;({ data, error } = await supabase.from('transactions').insert(stripTransferDetailColumns(payload)).select())
  }
  if (error) return json(400, { error: error.message })
  return json(200, (data ?? [])[0])
}

const updateTransaction = async (supabase, id, payload) => {
  const notConfigured = requireBackend(supabase)
  if (notConfigured) return notConfigured
  let { data, error } = await supabase.from('transactions').update(payload).eq('id', id).select()
  if (error && isMissingTransferSchemaError(error.message)) {
    ;({ data, error } = await supabase.from('transactions').update(stripTransferDetailColumns(payload)).eq('id', id).select())
  }
  if (error) return json(400, { error: error.message })
  return json(200, (data ?? [])[0])
}

const cardUpdatePayload = (body) => {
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

const cardCreatePayload = (body) => {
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

// --- Alert helpers ----------------------------------------------------------
const waitUntilOf = (ctx) => (typeof ctx?.waitUntil === 'function' ? ctx.waitUntil.bind(ctx) : undefined)

const resolveAlertMember = async (supabase, email) => {
  const normalized = String(email ?? '').trim().toLowerCase()
  if (!normalized) return { email: normalized, name: '', phone: '' }
  const { data } = await supabase
    .from('members')
    .select('name, email, phone')
    .eq('email', normalized)
    .maybeSingle()
  return {
    email: normalized,
    name: data?.name ?? '',
    phone: data?.phone ?? '',
  }
}

const brandForEnv = (env) => ({
  name: env.BRAND_NAME || 'Heritage Capital',
  supportEmail: env.ALERT_SUPPORT_EMAIL || env.CONTACT_TO_EMAIL || 'support@heritagecapital.live',
  appUrl: env.APP_BASE_URL || env.VITE_SITE_URL || 'https://heritage-capital.zencon-agency.workers.dev',
})

// --- API router -------------------------------------------------------------
// Alerts are settlement-triggered only (status=successful). Never trigger on pending/failed/non-settled events.
async function handleApi(request, env, url, ctx) {
  if (url.pathname === '/api/contact') return handleContact(request, env)

  const method = request.method
  const body = method === 'POST' || method === 'PUT' || method === 'PATCH' ? await readJson(request) : {}

  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEADERS })

  const supabase = getSupabase(env)

  // Public routes
  if (url.pathname === '/api/content' && method === 'GET') return handleContentGet(supabase)
  if (url.pathname === '/api/members/track' && method === 'POST') return trackMember(supabase, body)
  if (url.pathname === '/api/crypto/settings' && method === 'GET') return handleCryptoSettingsGet(supabase)
  if (url.pathname === '/api/cards/settings' && method === 'GET') return handleCardSettingsGet(supabase)
  if (url.pathname === '/api/deposits/settings' && method === 'GET') return handleDepositSettingsGet(supabase)
  if (url.pathname === '/api/payments/settings' && method === 'GET') return handlePaymentSettingsGet(supabase)
  if (url.pathname === '/api/members/cards' && method === 'GET') {
    const email = String(url.searchParams.get('email') ?? '').trim().toLowerCase()
    return handleMemberCards(supabase, email)
  }
  if (url.pathname === '/api/members/cards' && method === 'POST') {
    return handleMemberCardApply(supabase, body, env, ctx)
  }
  const cardMatch = url.pathname.match(/^\/api\/members\/cards\/([^/]+)$/)
  if (cardMatch && (method === 'PUT' || method === 'PATCH')) {
    return handleMemberCardUpdate(supabase, cardMatch[1], body)
  }
  if (url.pathname === '/api/members/investments' && method === 'GET') {
    const email = String(url.searchParams.get('email') ?? '').trim().toLowerCase()
    return handleMemberInvestments(supabase, email)
  }
  if (url.pathname === '/api/members/crypto/send' && method === 'POST') {
    return handleMemberCryptoSend(supabase, body, env, ctx)
  }
  if (url.pathname === '/api/members/crypto/trade' && method === 'POST') {
    return handleMemberCryptoTrade(supabase, body, env, ctx)
  }
  if (url.pathname === '/api/members/deposit' && method === 'POST') {
    return handleMemberDeposit(supabase, body, env, ctx)
  }
  if (url.pathname === '/api/members/payment' && method === 'POST') {
    return handleMemberPayment(supabase, body, env, ctx)
  }
  if (url.pathname === '/api/members/status' && method === 'GET') {
    const email = String(url.searchParams.get('email') ?? '').trim().toLowerCase()
    return handleMemberStatus(supabase, email)
  }
  if (url.pathname === '/api/members/transactions' && method === 'GET') {
    const email = String(url.searchParams.get('email') ?? '').trim().toLowerCase()
    return handleMemberTransactions(supabase, email)
  }
  if (url.pathname === '/api/members/register' && method === 'POST') return handleRegister(supabase, body)
  if (url.pathname === '/api/members/login' && method === 'POST') return handleLogin(supabase, body)
  if (url.pathname === '/api/investment-plans' && method === 'GET') return handleInvestmentPlans(supabase)

  // Auth routes
  if (url.pathname === '/api/admin/login' && method === 'POST') return adminLogin(request, env, body)
  if (url.pathname === '/api/admin/logout' && method === 'POST') {
    return json(200, { ok: true }, { 'Set-Cookie': clearCookie() })
  }
  if (url.pathname === '/api/admin/session' && method === 'GET') {
    const session = await getSession(request, env.SESSION_SECRET)
    return json(200, session ? { email: session.email, isAdmin: true } : { isAdmin: false })
  }

  // Everything below requires admin.
  const auth = await requireAdmin(request, env)
  if (!auth.ok) return auth.response

  if (url.pathname === '/api/admin/content' && method === 'PUT') {
    return handleContentPut(request, supabase, body)
  }
  if (url.pathname === '/api/admin/crypto-settings' && method === 'GET') {
    return handleCryptoSettingsGet(supabase)
  }
  if (url.pathname === '/api/admin/crypto-settings' && method === 'PUT') {
    return handleCryptoSettingsPut(supabase, body)
  }
  if (url.pathname === '/api/admin/card-settings' && method === 'GET') {
    return handleCardSettingsGet(supabase)
  }
  if (url.pathname === '/api/admin/card-settings' && method === 'PUT') {
    return handleCardSettingsPut(supabase, body)
  }
  if (url.pathname === '/api/admin/deposit-settings' && method === 'GET') {
    return handleDepositSettingsGet(supabase)
  }
  if (url.pathname === '/api/admin/deposit-settings' && method === 'PUT') {
    return handleDepositSettingsPut(supabase, body)
  }
  if (url.pathname === '/api/admin/payment-settings' && method === 'GET') {
    return handlePaymentSettingsGet(supabase)
  }
  if (url.pathname === '/api/admin/payment-settings' && method === 'PUT') {
    return handlePaymentSettingsPut(supabase, body)
  }

  const match = url.pathname.match(/^\/api\/admin\/(products|rates|rate-rows|members|investments|transactions|cards)(?:\/([^/]+))?$/)
  if (match) {
    const [, resource, id] = match
    const tables = { products: 'products', rates: 'rates', 'rate-rows': 'rate_rows', members: 'members', investments: 'investments', transactions: 'transactions', cards: 'cards' }
    const mappers = { products: productRow, rates: rateRow, 'rate-rows': rateTableRow, members: memberRow, investments: investmentRow, transactions: transactionRow, cards: cardRow }
    const orderBy = { products: 'sort_order', rates: 'sort_order', 'rate-rows': 'sort_order', members: 'created_at', investments: 'created_at', transactions: 'datetime', cards: 'created_at' }
    const payloads = { products: productPayload, rates: ratePayload, 'rate-rows': rateTablePayload, members: memberPayload, investments: investmentPayload, transactions: transactionPayload, cards: cardUpdatePayload }
    const createPayloads = { products: productPayload, rates: ratePayload, 'rate-rows': rateTablePayload, members: memberCreatePayload, investments: investmentPayload, transactions: transactionPayload, cards: cardCreatePayload }
    const table = tables[resource]
    const mapper = mappers[resource]
    const payloadFn = payloads[resource]
    const createPayloadFn = createPayloads[resource]

    if (method === 'GET' && !id) return list(supabase, table, mapper, orderBy[resource])
    if (method === 'POST' && !id) {
      const response = resource === 'transactions'
        ? await createTransaction(supabase, createPayloadFn(body))
        : await create(supabase, table, createPayloadFn(body))
      if (resource === 'transactions' && response.status === 200) {
        const created = await response.clone().json().catch(() => null)
        if (created && String(created.status ?? '').toLowerCase() === 'successful') {
          const member = await resolveAlertMember(supabase, created.memberEmail ?? created.member_email)
          notifyTransactionSettled({
            env,
            waitUntil: waitUntilOf(ctx),
            transaction: normalizeTransaction(created),
            member,
            brand: brandForEnv(env),
            action: 'create',
          })
        }
      }
      return response
    }
    if (method === 'PUT' && id) {
      let previousStatus = null
      if (resource === 'transactions') {
        const { data: before } = await supabase.from('transactions').select('status').eq('id', id).maybeSingle()
        previousStatus = before?.status ?? null
      }
      const response = resource === 'transactions'
        ? await updateTransaction(supabase, id, payloadFn(body))
        : await update(supabase, table, id, payloadFn(body))
      if (resource === 'transactions' && response.status === 200) {
        const updated = await response.clone().json().catch(() => null)
        if (updated) {
          const member = await resolveAlertMember(supabase, updated.memberEmail ?? updated.member_email)
          notifyTransactionSettled({
            env,
            waitUntil: waitUntilOf(ctx),
            transaction: normalizeTransaction(updated),
            member,
            brand: brandForEnv(env),
            previousStatus,
            action: 'status_transition',
          })
        }
      }
      return response
    }
    if (method === 'DELETE' && id) return remove(supabase, table, id)
  }

  return json(404, { error: 'Not found.' })
}

// --- Asset serving with SPA fallback + security headers ---------------------
async function serveAssets(request, env) {
  const response = await env.ASSETS.fetch(request)
  if (response.status === 404) {
    const url = new URL(request.url)
    const hasExtension = /\.[a-zA-Z0-9]+$/.test(url.pathname)
    if (!hasExtension) {
      const indexRequest = new Request(new URL('/index.html', url), request)
      return withSecurityHeaders(await env.ASSETS.fetch(indexRequest))
    }
  }
  return withSecurityHeaders(response)
}

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers)
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value)
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      return handleApi(request, env, url, ctx)
    }
    return serveAssets(request, env)
  },
}

// Exported for the backend validation tests.
export { parseTransferDetails, isMissingTransferSchemaError, memberPayload, memberCreatePayload }

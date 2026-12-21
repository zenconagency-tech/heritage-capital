/**
 * Transaction settlement alerts (email + SMS).
 *
 * Settlement-triggered only: alerts fire when a transaction is persisted as
 * `successful` (final/settled). They MUST NOT fire for pending, failed, or
 * merely-created/non-settled records. See shouldAlertOnSettlement().
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const trim = (value, max = 500) => String(value ?? '').trim().slice(0, max)

const roundMoney = (value) => {
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : 0
}

export const money = (amount, currency = 'USD') => {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(roundMoney(amount))
  } catch {
    return `$${roundMoney(amount).toFixed(2)}`
  }
}

const isSuccessful = (status) => String(status ?? '').trim().toLowerCase() === 'successful'

/**
 * Returns true only for a final settlement transition/write.
 * - create: alert when the new row is successful (settled on write).
 * - update: alert only when status transitions TO successful (not when it was
 *   already successful, and never for pending/failed).
 */
export function shouldAlertOnSettlement({ nextStatus, previousStatus = null, action }) {
  if (!isSuccessful(nextStatus)) return false
  if (action === 'create') return true
  if (action === 'status_transition') return !isSuccessful(previousStatus)
  return false
}

export function normalizeTransaction(row) {
  if (!row || typeof row !== 'object') return null
  return {
    id: row.id ?? null,
    memberEmail: String(row.memberEmail ?? row.member_email ?? '').trim().toLowerCase(),
    name: trim(row.name ?? 'Transaction', 120),
    type: String(row.type ?? '').trim().toLowerCase() || 'debit',
    status: String(row.status ?? '').trim().toLowerCase(),
    amount: roundMoney(row.amount),
    category: trim(row.category ?? 'General', 60),
    dateTime: row.dateTime ?? row.datetime ?? row.createdAt ?? row.created_at ?? new Date().toISOString(),
    reference: trim(row.id ?? row.reference ?? '', 120),
  }
}

export function buildTransactionAlert({ transaction, member, brand = {} }) {
  const tx = normalizeTransaction(transaction)
  if (!tx) return null

  const brandName = trim(brand.name ?? 'Heritage Capital', 80)
  const supportEmail = trim(brand.supportEmail ?? 'support@heritagecapital.example', 160)
  const appUrl = trim(brand.appUrl ?? 'https://heritage-capital.zencon-agency.workers.dev', 200)
  const recipientName = trim(member?.name ?? member?.fullName ?? 'there', 120) || 'there'
  const recipientEmail = String(member?.email ?? tx.memberEmail ?? '').trim().toLowerCase()
  const recipientPhone = trim(member?.phone ?? member?.phoneNumber ?? '', 40)

  const direction = tx.type === 'credit' ? 'Credit' : 'Debit'
  const amount = money(tx.amount)
  const subject = `${brandName}: ${direction} ${amount} ${tx.type === 'credit' ? 'received' : 'confirmed'}`
  const preheader = `${tx.name} (${tx.category}) has been settled.`

  const text = [
    `Hi ${recipientName},`,
    '',
    `Your transaction has been settled.`,
    '',
    `Type: ${direction}`,
    `Name: ${tx.name}`,
    `Amount: ${amount}`,
    `Category: ${tx.category}`,
    `Status: Settled`,
    `Reference: ${tx.reference || 'N/A'}`,
    `Date: ${new Date(tx.dateTime).toUTCString()}`,
    '',
    `If you did not authorize this activity, contact ${supportEmail} immediately.`,
    '',
    `${brandName}`,
    appUrl,
  ].join('\n')

  const smsText = trim(
    `${brandName}: ${direction} ${amount} (${tx.name}) settled. Ref: ${tx.reference || 'N/A'}. If not you, contact ${supportEmail}.`,
    320,
  )

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f6f7fb;font-family:Arial,Helvetica,sans-serif;color:#111827;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;border:1px solid #e5e7eb;padding:24px;">
          <tr><td style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#6b7280;">${escapeHtml(brandName)}</td></tr>
          <tr><td style="padding-top:12px;font-size:22px;font-weight:700;color:#111827;">Transaction settled</td></tr>
          <tr><td style="padding-top:8px;font-size:14px;line-height:1.6;color:#374151;">Hi ${escapeHtml(recipientName)}, your transaction has been settled.</td></tr>
          <tr><td style="padding-top:16px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.7;color:#111827;">
              ${row('Type', direction)}
              ${row('Name', tx.name)}
              ${row('Amount', amount)}
              ${row('Category', tx.category)}
              ${row('Status', 'Settled')}
              ${row('Reference', tx.reference || 'N/A')}
              ${row('Date', new Date(tx.dateTime).toUTCString())}
            </table>
          </td></tr>
          <tr><td style="padding-top:18px;font-size:13px;line-height:1.6;color:#6b7280;">If you did not authorize this activity, contact <a href="mailto:${escapeAttr(supportEmail)}" style="color:#1d4ed8;">${escapeHtml(supportEmail)}</a> immediately.</td></tr>
          <tr><td style="padding-top:18px;font-size:12px;color:#9ca3af;">${escapeHtml(brandName)} &middot; <a href="${escapeAttr(appUrl)}" style="color:#6b7280;">${escapeHtml(appUrl)}</a></td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`

  return {
    // tenant-aware routing key: alerts are scoped to the owning member (tenant).
    tenantId: tx.memberEmail,
    channels: ['email', 'sms'],
    recipient: { email: recipientEmail, phone: recipientPhone, name: recipientName },
    email: EMAIL_RE.test(recipientEmail)
      ? { to: recipientEmail, subject, html, text }
      : null,
    sms: recipientPhone
      ? { to: recipientPhone, text: smsText }
      : null,
    meta: { transactionId: tx.id, status: tx.status, category: tx.category },
  }
}

function row(label, value) {
  return `<tr><td style="padding:6px 0;color:#6b7280;width:120px;">${escapeHtml(label)}</td><td style="padding:6px 0;font-weight:600;color:#111827;">${escapeHtml(String(value))}</td></tr>`
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/`/g, '&#96;')
}

async function sendEmailViaResend(env, email) {
  const apiKey = env.RESEND_API_KEY
  const from = env.ALERT_FROM_EMAIL || env.CONTACT_FROM_EMAIL
  if (!apiKey || !from) {
    return { channel: 'email', ok: false, skipped: true, reason: 'missing_config' }
  }
  if (!email?.to) return { channel: 'email', ok: false, skipped: true, reason: 'missing_recipient' }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [email.to],
      subject: email.subject,
      html: email.html,
      text: email.text,
    }),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    console.error('[alerts] Resend error', response.status, detail)
    return { channel: 'email', ok: false, status: response.status }
  }
  return { channel: 'email', ok: true }
}

async function sendSmsViaTermii(env, sms) {
  const apiKey = env.TERMII_API_KEY
  const senderId = env.TERMII_SENDER_ID || 'Heritage'
  if (!apiKey) {
    return { channel: 'sms', ok: false, skipped: true, reason: 'missing_config' }
  }
  if (!sms?.to) return { channel: 'sms', ok: false, skipped: true, reason: 'missing_recipient' }

  const baseUrl = (env.TERMII_BASE_URL || 'https://v3.api.termii.com').replace(/\/$/, '')
  const response = await fetch(`${baseUrl}/api/sms/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to: sms.to,
      from: senderId,
      sms: sms.text,
      type: 'plain',
      channel: env.TERMII_CHANNEL || 'generic',
      api_key: apiKey,
    }),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    console.error('[alerts] Termii error', response.status, detail)
    return { channel: 'sms', ok: false, status: response.status }
  }
  return { channel: 'sms', ok: true }
}

/**
 * Send a settlement alert over configured channels (email + sms).
 * Never throws to the caller; failures are logged so they don't break the
 * already-settled transaction response.
 */
export async function dispatchTransactionAlert({ env, transaction, member, brand }) {
  const alert = buildTransactionAlert({ transaction, member, brand })
  if (!alert) return { ok: false, reason: 'invalid_transaction' }

  // Tenant guard: never send an alert to a recipient outside the tx owner.
  const owner = String(transaction?.memberEmail ?? transaction?.member_email ?? '').trim().toLowerCase()
  if (!owner || alert.tenantId !== owner) {
    console.error('[alerts] tenant mismatch, skipping', { owner, tenantId: alert.tenantId })
    return { ok: false, reason: 'tenant_mismatch' }
  }

  const results = await Promise.allSettled([
    sendEmailViaResend(env, alert.email),
    sendSmsViaTermii(env, alert.sms),
  ])

  const channels = results.map((r) => (r.status === 'fulfilled' ? r.value : { ok: false, reason: 'exception' }))
  const ok = channels.some((c) => c.ok)
  return { ok, channels, tenantId: alert.tenantId }
}

/**
 * "Listener" entrypoint: call after a transaction is persisted as settled.
 * Queued/non-blocking when a waitUntil function is provided (Cloudflare Worker);
 * otherwise runs as a best-effort async task (Netlify) and is still safe to await.
 */
export function notifyTransactionSettled({ env, waitUntil, transaction, member, brand, previousStatus = null, action = 'create' }) {
  if (!shouldAlertOnSettlement({ nextStatus: transaction?.status ?? transaction?.status, previousStatus, action })) {
    return { queued: false, reason: 'not_settled' }
  }

  const job = dispatchTransactionAlert({ env, transaction, member, brand }).catch((error) => {
    console.error('[alerts] dispatch failed', error)
    return { ok: false, reason: 'dispatch_error' }
  })

  if (typeof waitUntil === 'function') {
    waitUntil(job)
    return { queued: true }
  }
  return { queued: false, promise: job }
}

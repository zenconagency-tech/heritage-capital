// @ts-nocheck - imported JS module has no TS declarations; Vitest runs this file directly.
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  buildTransactionAlert,
  dispatchTransactionAlert,
  notifyTransactionSettled,
  shouldAlertOnSettlement,
} from '../../server/transactionAlerts.mjs'

const baseTx = {
  id: 'tx_123',
  memberEmail: 'member@example.com',
  name: 'Payment to Ada Lovelace',
  type: 'debit',
  status: 'successful',
  amount: 125.5,
  category: 'Transfer',
  dateTime: '2026-01-01T12:00:00.000Z',
}

describe('transaction settlement alerts', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('settlement triggers the alert (correct channels + recipient)', async () => {
    const fetchMock = vi.fn(async (_url: string) => {
      return {
        ok: true,
        status: 200,
        text: async () => '',
      } as any
    })
    globalThis.fetch = fetchMock as any

    const env = {
      RESEND_API_KEY: 're_test_key',
      ALERT_FROM_EMAIL: 'Heritage Capital <alerts@heritagecapital.example>',
      TERMII_API_KEY: 'termii_test_key',
      TERMII_SENDER_ID: 'Heritage',
      BRAND_NAME: 'Heritage Capital',
      APP_BASE_URL: 'https://app.heritagecapital.example',
      ALERT_SUPPORT_EMAIL: 'support@heritagecapital.example',
    }

    const waitUntil = vi.fn()
    const result = notifyTransactionSettled({
      env,
      waitUntil,
      transaction: baseTx,
      member: { email: 'member@example.com', name: 'Ada Lovelace', phone: '+15550001111' },
      action: 'create',
    })

    expect(result).toEqual({ queued: true })
    expect(waitUntil).toHaveBeenCalledTimes(1)

    // run the queued job
    const job = waitUntil.mock.calls[0][0]
    const dispatchResult = await job

    expect(dispatchResult.ok).toBe(true)
    expect(dispatchResult.tenantId).toBe('member@example.com')
    expect(dispatchResult.channels.map((c: any) => c.channel).sort()).toEqual(['email', 'sms'])
    expect(dispatchResult.channels.every((c: any) => c.ok)).toBe(true)

    expect(fetchMock).toHaveBeenCalledTimes(2)

    const [resendUrl, resendInit] = fetchMock.mock.calls.find((c: any[]) => String(c[0]).includes('resend.com')) as any
    expect(resendUrl).toBe('https://api.resend.com/emails')
    const resendBody = JSON.parse(resendInit.body)
    expect(resendBody.to).toEqual(['member@example.com'])
    expect(resendBody.from).toContain('alerts@heritagecapital.example')
    expect(resendBody.subject).toContain('Debit')
    expect(resendBody.subject).toContain('$125.50')
    expect(resendBody.text).toContain('settled')
    expect(resendBody.text).toContain('tx_123')

    const [termiiUrl, termiiInit] = fetchMock.mock.calls.find((c: any[]) => String(c[0]).includes('termii.com')) as any
    expect(termiiUrl).toBe('https://v3.api.termii.com/api/sms/send')
    const termiiBody = JSON.parse(termiiInit.body)
    expect(termiiBody.to).toBe('+15550001111')
    expect(termiiBody.api_key).toBe('termii_test_key')
    expect(termiiBody.sms).toContain('settled')
    expect(termiiBody.sms).toContain('$125.50')
  })

  it('a non-settlement event (e.g., pending) does NOT trigger it', async () => {
    const fetchMock = vi.fn()
    globalThis.fetch = fetchMock as any

    const waitUntil = vi.fn()
    const pendingResult = notifyTransactionSettled({
      env: { RESEND_API_KEY: 're_test_key', TERMII_API_KEY: 'termii_test_key' },
      waitUntil,
      transaction: { ...baseTx, status: 'pending' },
      member: { email: 'member@example.com', name: 'Ada Lovelace', phone: '+15550001111' },
      action: 'create',
    })

    expect(pendingResult).toEqual({ queued: false, reason: 'not_settled' })
    expect(waitUntil).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()

    // also guard the direct helper
    expect(shouldAlertOnSettlement({ nextStatus: 'pending', action: 'create' })).toBe(false)
    expect(shouldAlertOnSettlement({ nextStatus: 'failed', action: 'create' })).toBe(false)
    // update that stays non-settled / not a transition to successful must not alert
    expect(shouldAlertOnSettlement({ previousStatus: 'pending', nextStatus: 'failed', action: 'status_transition' })).toBe(false)
    expect(shouldAlertOnSettlement({ previousStatus: 'successful', nextStatus: 'successful', action: 'status_transition' })).toBe(false)
    // but a transition TO successful does alert
    expect(shouldAlertOnSettlement({ previousStatus: 'pending', nextStatus: 'successful', action: 'status_transition' })).toBe(true)
  })

  it('builds a tenant-scoped alert (recipient derived from the transaction owner)', async () => {
    const alert = buildTransactionAlert({
      transaction: baseTx,
      member: { email: 'member@example.com', name: 'Ada', phone: '+15550001111' },
      brand: { name: 'Heritage Capital', supportEmail: 'support@heritagecapital.example', appUrl: 'https://app.heritagecapital.example' },
    })
    expect(alert?.tenantId).toBe('member@example.com')
    expect(alert?.recipient.email).toBe('member@example.com')
    expect(alert?.channels).toEqual(['email', 'sms'])

    // tenant guard: missing/blank owner is never alerted
    const fetchMock = vi.fn()
    globalThis.fetch = fetchMock as any
    const res = await dispatchTransactionAlert({
      env: { RESEND_API_KEY: 'x', TERMII_API_KEY: 'y' },
      transaction: { ...baseTx, memberEmail: '' },
      member: { email: '', name: '' },
      brand: {},
    })
    expect(res.ok).toBe(false)
    expect(res.reason).toBe('tenant_mismatch')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

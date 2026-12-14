import { describe, expect, it } from 'vitest'
import {
  isMissingTransferSchemaError as isMissingWorkerSchemaError,
  parseTransferDetails as parseWorkerTransfer,
} from '../../worker.mjs'
import {
  isMissingTransferSchemaError as isMissingNetlifySchemaError,
  parseTransferDetails as parseNetlifyTransfer,
} from '../../netlify/functions/admin.mjs'

const implementations = [
  ['Worker', parseWorkerTransfer, isMissingWorkerSchemaError],
  ['Netlify', parseNetlifyTransfer, isMissingNetlifySchemaError],
] as const

describe.each(implementations)('%s transfer details', (_label, parse, isMissingSchemaError) => {
  it('accepts a domestic transfer and normalises the routing number', () => {
    const result = parse({
      transferType: 'domestic',
      bankName: 'First National Bank',
      routingNumber: '125 000 105',
      accountNumber: '1234567890',
    })
    expect(result.error).toBeUndefined()
    expect(result.details).toEqual({
      transferType: 'domestic',
      bankName: 'First National Bank',
      routingNumber: '125000105',
      swiftCode: '',
      intermediarySwiftCode: '',
      accountNumber: '1234567890',
    })
  })

  it('rejects domestic routing numbers that are not exactly 9 digits', () => {
    const base = { transferType: 'domestic', bankName: 'First National Bank', accountNumber: '1234567890' }
    for (const routingNumber of ['12500010', '1250001055', '12500a105', '']) {
      const result = parse({ ...base, routingNumber })
      expect(result.details).toBeUndefined()
      expect(result.error).toBe('Routing number must be exactly 9 digits.')
    }
  })

  it('rejects account numbers outside the 5–34 alphanumeric range', () => {
    const base = { transferType: 'domestic', bankName: 'First National Bank', routingNumber: '125000105' }
    for (const accountNumber of ['1234', 'A'.repeat(35), '12345-6789', '']) {
      const result = parse({ ...base, accountNumber })
      expect(result.details).toBeUndefined()
      expect(result.error).toBe('Account number must be 5–34 letters and numbers.')
    }
  })

  it('accepts an international SWIFT transfer and uppercases the codes', () => {
    const result = parse({
      transferType: 'international',
      bankName: 'Deutsche Bank',
      swiftCode: 'deutgbkbxxx',
      accountNumber: 'DE89370400440532013000',
    })
    expect(result.error).toBeUndefined()
    expect(result.details).toEqual({
      transferType: 'international',
      bankName: 'Deutsche Bank',
      routingNumber: '',
      swiftCode: 'DEUTGBKBXXX',
      intermediarySwiftCode: '',
      accountNumber: 'DE89370400440532013000',
    })
  })

  it('accepts an optional intermediary SWIFT/BIC', () => {
    const result = parse({
      transferType: 'international',
      bankName: 'Deutsche Bank',
      swiftCode: 'DEUTGBKBXXX',
      intermediarySwiftCode: 'chasus33xxx',
      accountNumber: 'DE89370400440532013000',
    })
    expect(result.error).toBeUndefined()
    expect(result.details?.intermediarySwiftCode).toBe('CHASUS33XXX')
  })

  it('rejects invalid or over-length SWIFT/BIC codes', () => {
    const base = {
      transferType: 'international',
      bankName: 'Deutsche Bank',
      accountNumber: 'DE89370400440532013000',
    }
    for (const swiftCode of ['12345678', 'DEUTGB', 'DEUTGBKBXXXX', '', 'DEUTGBKBX!']) {
      const result = parse({ ...base, swiftCode })
      expect(result.details).toBeUndefined()
      expect(result.error).toBe('SWIFT/BIC must be 8 or 11 characters and start with 6 letters.')
    }
  })

  it('rejects an invalid intermediary SWIFT/BIC when one is supplied', () => {
    const result = parse({
      transferType: 'international',
      bankName: 'Deutsche Bank',
      swiftCode: 'DEUTGBKBXXX',
      intermediarySwiftCode: '12345678',
      accountNumber: 'DE89370400440532013000',
    })
    expect(result.details).toBeUndefined()
    expect(result.error).toBe(
      'Intermediary SWIFT/BIC must be 8 or 11 characters and start with 6 letters.',
    )
  })

  it('requires the beneficiary bank name for every transfer', () => {
    const domestic = parse({
      transferType: 'domestic',
      bankName: '   ',
      routingNumber: '125000105',
      accountNumber: '1234567890',
    })
    expect(domestic.details).toBeUndefined()
    expect(domestic.error).toBe('Bank name is required.')

    const international = parse({
      transferType: 'international',
      swiftCode: 'DEUTGBKBXXX',
      accountNumber: 'DE89370400440532013000',
    })
    expect(international.details).toBeUndefined()
    expect(international.error).toBe('Bank name is required.')
  })

  it('leaves identifiers blank for non-transfer payment flows', () => {
    const result = parse({ name: 'Acme', amountUsd: 10 })
    expect(result.error).toBeUndefined()
    expect(result.details).toEqual({
      transferType: '',
      bankName: '',
      routingNumber: '',
      swiftCode: '',
      intermediarySwiftCode: '',
      accountNumber: '',
    })
  })

  it('detects a missing transfer-details migration but not unrelated errors', () => {
    expect(isMissingSchemaError('column "transfer_type" does not exist')).toBe(true)
    expect(isMissingSchemaError('column "bank_name" does not exist')).toBe(true)
    expect(
      isMissingSchemaError("Could not find the 'swift_code' column of 'transactions' in the schema cache"),
    ).toBe(true)
    expect(isMissingSchemaError('duplicate key value violates unique constraint')).toBe(false)
    expect(isMissingSchemaError('permission denied for table transactions')).toBe(false)
  })
})

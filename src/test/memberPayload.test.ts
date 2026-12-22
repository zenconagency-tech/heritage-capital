// @ts-nocheck - imported JS module has no TS declarations; Vitest runs this file directly.
import { describe, expect, it } from 'vitest'
import {
  memberPayload as workerMemberPayload,
  memberCreatePayload as workerMemberCreatePayload,
} from '../../worker.mjs'
import {
  memberPayload as netlifyMemberPayload,
  memberCreatePayload as netlifyMemberCreatePayload,
} from '../../netlify/functions/admin.mjs'

const implementations = [
  ['Worker', workerMemberPayload, workerMemberCreatePayload],
  ['Netlify', netlifyMemberPayload, netlifyMemberCreatePayload],
] as const

const smallId = 'data:image/png;base64,aWQ='
const smallProof = 'data:application/pdf;base64,cHJvb2Y='

describe.each(implementations)('%s member payload', (_label, payload, createPayload) => {
  it('only includes fields present in a partial update', () => {
    expect(payload({ suspended: true })).toEqual({ suspended: true })
    expect(payload({ status: 'approved' })).toEqual({ status: 'approved' })
  })

  it('persists address and KYC document fields on update', () => {
    expect(
      payload({
        address: '  12 Heritage Way, Springfield  ',
        idDocumentName: 'passport.png',
        idDocumentData: smallId,
        proofOfAddressName: 'utility.pdf',
        proofOfAddressData: smallProof,
      }),
    ).toEqual({
      address: '12 Heritage Way, Springfield',
      id_document_name: 'passport.png',
      id_document_data: smallId,
      proof_of_address_name: 'utility.pdf',
      proof_of_address_data: smallProof,
    })
  })

  it('clears a document when its data is emptied', () => {
    expect(payload({ idDocumentData: '', idDocumentName: 'old.png' })).toEqual({
      id_document_data: '',
      id_document_name: '',
    })
  })

  it('ignores invalid or oversized document data', () => {
    const oversized = `data:image/png;base64,${'a'.repeat(2_800_000)}`
    expect(payload({ idDocumentData: oversized, idDocumentName: 'huge.png' })).toEqual({})
    expect(payload({ proofOfAddressData: 'not-a-data-url', proofOfAddressName: 'bad.txt' })).toEqual({})
  })

  it('includes KYC fields and defaults when creating a member', () => {
    const created = createPayload({
      email: 'Member@Example.com ',
      name: 'Ada Lovelace',
      address: '12 Heritage Way',
      idDocumentName: 'passport.png',
      idDocumentData: smallId,
    })
    expect(created).toMatchObject({
      email: 'member@example.com',
      name: 'Ada Lovelace',
      address: '12 Heritage Way',
      id_document_name: 'passport.png',
      id_document_data: smallId,
      status: 'pending',
      account_type: 'personal',
    })
    expect(created.account_number).toMatch(/^\d{12}$/)
    expect(created.routing_number).toMatch(/^0210000\d{2}$/)
  })
})

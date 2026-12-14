// Minimal types for the plain-JS backend helpers imported by tests.
// The Worker and the Netlify function are .mjs files, so they have no
// TypeScript declarations of their own.

declare module '*.mjs' {
  export type TransferDetails = {
    transferType: '' | 'domestic' | 'international'
    bankName: string
    routingNumber: string
    swiftCode: string
    intermediarySwiftCode: string
    accountNumber: string
  }

  export const parseTransferDetails: (body: Record<string, unknown>) => {
    details?: TransferDetails
    error?: string
  }

  export const isMissingTransferSchemaError: (message: unknown) => boolean
}

export const currencies = [
  { code: 'USD', name: 'US Dollar', symbol: '$', usdPerUnit: 1, decimals: 2, locale: 'en-US' },
  { code: 'EUR', name: 'Euro', symbol: '€', usdPerUnit: 1.0842, decimals: 2, locale: 'de-DE' },
  { code: 'GBP', name: 'British Pound', symbol: '£', usdPerUnit: 1.2718, decimals: 2, locale: 'en-GB' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', usdPerUnit: 0.0067, decimals: 0, locale: 'ja-JP' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', usdPerUnit: 1.1284, decimals: 2, locale: 'de-CH' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', usdPerUnit: 0.7342, decimals: 2, locale: 'en-CA' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', usdPerUnit: 0.6628, decimals: 2, locale: 'en-AU' },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', usdPerUnit: 0.00066, decimals: 2, locale: 'en-NG' },
  { code: 'BTC', name: 'Bitcoin', symbol: '₿', usdPerUnit: 68420.5, decimals: 6, locale: 'en-US' },
] as const

export type CurrencyCode = (typeof currencies)[number]['code']

export const currencyByCode = Object.fromEntries(
  currencies.map((currency) => [currency.code, currency]),
) as Record<CurrencyCode, (typeof currencies)[number]>

export const fallbackFxRates = Object.fromEntries(
  currencies.map((currency) => [currency.code, currency.usdPerUnit]),
) as Record<CurrencyCode, number>

export type AccountType = 'personal' | 'business' | 'loans' | 'wealth' | 'investment'

export const accountTypeOptions: { value: AccountType; label: string }[] = [
  { value: 'personal', label: 'Personal account' },
  { value: 'business', label: 'Business account' },
  { value: 'loans', label: 'Lending' },
  { value: 'wealth', label: 'Wealth & retirement' },
  { value: 'investment', label: 'Investment account' },
]

export type RegisterPayload = {
  name: string
  email: string
  phone: string
  address: string
  idDocumentName: string
  idDocumentData: string
  proofOfAddressName: string
  proofOfAddressData: string
  password: string
  accountType: AccountType
}

type Result = { ok: boolean; error?: string }

async function postJson(path: string, payload: unknown): Promise<Result> {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : 'Something went wrong. Please try again.'
      return { ok: false, error: message }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: 'Network error. Please check your connection and try again.' }
  }
}

export function registerMember(payload: RegisterPayload): Promise<Result> {
  return postJson('/api/members/register', payload)
}

export function loginMember(email: string, password: string): Promise<Result> {
  return postJson('/api/members/login', { email, password })
}

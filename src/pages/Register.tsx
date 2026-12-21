import { useState } from 'react'
import type { FormEvent } from 'react'
import { CheckCircle2, LockKeyhole, TriangleAlert } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHero } from '../components/PageHero'
import { accountTypeOptions, registerMember } from '../services/auth'
import type { AccountType } from '../services/auth'
import { pageHeroes } from '../data/pageHeroes'

export function Register() {
  const [searchParams] = useSearchParams()
  const requestedType = searchParams.get('type')
  const initialType: AccountType = accountTypeOptions.some((option) => option.value === requestedType)
    ? (requestedType as AccountType)
    : 'personal'
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result ?? ''))
      reader.onerror = () => reject(new Error('file_read_failed'))
      reader.readAsDataURL(file)
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const email = String(data.get('email') ?? '').trim()
    const phone = String(data.get('phone') ?? '').trim()
    const address = String(data.get('address') ?? '').trim()
    const password = String(data.get('password') ?? '')
    const accountType = String(data.get('accountType') ?? 'personal') as AccountType
    const idDocumentFile = data.get('idDocument')
    const proofOfAddressFile = data.get('proofOfAddress')

    if (!name || !email || !password || !address) {
      setError('Please complete all required fields to continue.')
      return
    }
    if (phone && !/^[+()\d\s.-]{7,40}$/.test(phone)) {
      setError('Please enter a valid phone number.')
      return
    }
    if (!(idDocumentFile instanceof File) || !idDocumentFile.name) {
      setError('Please upload a valid ID card.')
      return
    }
    if (!(proofOfAddressFile instanceof File) || !proofOfAddressFile.name) {
      setError('Please upload proof of address (utility bill or phone bill).')
      return
    }
    const maxBytes = 2 * 1024 * 1024
    if (idDocumentFile.size > maxBytes || proofOfAddressFile.size > maxBytes) {
      setError('Each uploaded file must be 2MB or smaller.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const [idDocumentData, proofOfAddressData] = await Promise.all([
        readFileAsDataUrl(idDocumentFile),
        readFileAsDataUrl(proofOfAddressFile),
      ])
      const result = await registerMember({
        name,
        email,
        phone,
        address,
        idDocumentName: idDocumentFile.name,
        idDocumentData,
        proofOfAddressName: proofOfAddressFile.name,
        proofOfAddressData,
        password,
        accountType,
      })
      if (!result.ok) {
        setError(result.error ?? 'We could not create your account. Please try again.')
        return
      }
      setSuccess(true)
    } catch {
      setError('We could not read the selected files. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <PageHero
        image={pageHeroes.openAccount}
        eyebrow="Open an account"
        title="Create your Heritage Capital account."
        description="Choose your account type and submit your application. We'll review it and you'll be able to sign in once approved."
        crumb="Open an account"
      />

      <section className="container-page py-20 sm:py-24">
        <div className="mx-auto max-w-md">
          <div className="surface-card p-8 sm:p-10">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              <LockKeyhole className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-6 text-2xl font-semibold">Apply for an account</h2>
            <p className="mt-2 text-sm leading-7 text-brand-600">
              Applications are reviewed by our team. You'll be notified once your account is approved.
            </p>

            {success ? (
              <div role="status" className="mt-8 rounded-3xl bg-brand-50 p-8 text-center">
                <CheckCircle2 className="mx-auto size-10 text-brand-600" aria-hidden="true" />
                <h3 className="mt-4 text-xl font-semibold">Application received</h3>
                <p className="mt-2 text-sm leading-7 text-brand-700">
                  Thanks for applying. Once your application is approved, you'll be able to sign in.
                </p>
                <Link
                  to="/login"
                  className="mt-6 inline-flex items-center justify-center rounded-full bg-brand-950 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
                >
                  Return to sign in
                </Link>
              </div>
            ) : (
              <form className="mt-8 grid gap-5" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="accountType" className="block text-sm font-semibold">
                    Account type
                  </label>
                  <select id="accountType" name="accountType" defaultValue={initialType} className="input-field">
                    {accountTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="name" className="block text-sm font-semibold">
                    Full name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Your name"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-semibold">
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="block text-sm font-semibold">
                    Phone number <span className="font-normal text-brand-500">(for SMS alerts)</span>
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+1 (555) 000-0000"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="address" className="block text-sm font-semibold">
                    Residential address
                  </label>
                  <textarea
                    id="address"
                    name="address"
                    required
                    autoComplete="street-address"
                    placeholder="Street, city, state, ZIP/postal code"
                    className="input-field min-h-24 resize-y"
                  />
                </div>
                <div>
                  <label htmlFor="idDocument" className="block text-sm font-semibold">
                    Valid ID card upload
                  </label>
                  <input
                    id="idDocument"
                    name="idDocument"
                    type="file"
                    required
                    accept="image/*,.pdf"
                    className="input-field file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand-800"
                  />
                  <p className="mt-2 text-xs leading-5 text-brand-500">Upload a government-issued ID (image or PDF, max 2MB).</p>
                </div>
                <div>
                  <label htmlFor="proofOfAddress" className="block text-sm font-semibold">
                    Proof of address
                  </label>
                  <input
                    id="proofOfAddress"
                    name="proofOfAddress"
                    type="file"
                    required
                    accept="image/*,.pdf"
                    className="input-field file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand-800"
                  />
                  <p className="mt-2 text-xs leading-5 text-brand-500">Utility bill or phone bill showing your address (image or PDF, max 2MB).</p>
                </div>
                <div>
                  <label htmlFor="password" className="block text-sm font-semibold">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    className="input-field"
                  />
                </div>

                {error && (
                  <p role="alert" className="flex items-start gap-2 rounded-2xl bg-red-50 p-4 text-sm text-red-700">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center rounded-full bg-brand-950 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Submitting…' : 'Submit application'}
                </button>
              </form>
            )}
          </div>

          <div className="mt-6 text-center text-sm text-brand-700">
            Already have an account?{' '}
            <Link className="font-semibold hover:text-brand-950" to="/login">
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

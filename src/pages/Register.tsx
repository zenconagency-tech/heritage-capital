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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    const accountType = String(data.get('accountType') ?? 'personal') as AccountType

    if (!name || !email || !password) {
      setError('Please complete all fields to continue.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    setError(null)
    const result = await registerMember({ name, email, password, accountType })
    setSubmitting(false)
    if (!result.ok) {
      setError(result.error ?? 'We could not create your account. Please try again.')
      return
    }

    setSuccess(true)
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

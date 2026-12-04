import { useState } from 'react'
import type { FormEvent } from 'react'
import { LockKeyhole, Mail } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHero } from '../components/PageHero'
import { useAuth } from '../context/authStore'
import { loginMember } from '../services/auth'
import { pageHeroes } from '../data/pageHeroes'

export function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')

    if (!email || !password) {
      setError('Enter your email and password to continue.')
      return
    }

    setSubmitting(true)
    setError(null)
    const result = await loginMember(email, password)
    setSubmitting(false)
    if (!result.ok) {
      setError(result.error ?? 'Sign in failed.')
      return
    }

    signIn(email)
    navigate('/dashboard')
  }

  return (
    <>
      <PageHero
        image={pageHeroes.signIn}
        eyebrow="Member access"
        title="Sign in to Heritage Capital."
        description="Access your accounts, cards, and messages in one secure place."
        crumb="Sign in"
      />

      <section className="container-page py-20 sm:py-24">
        <div className="mx-auto max-w-md">
          <div className="surface-card p-8 sm:p-10">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              <LockKeyhole className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-6 text-2xl font-semibold">Welcome back</h2>
            <p className="mt-2 text-sm leading-7 text-brand-600">
              Sign in to access your accounts, cards, and messages.
            </p>

            <form className="mt-8 grid gap-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="email" className="block text-sm font-semibold">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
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
                  autoComplete="current-password"
                  placeholder="Your password"
                  className="input-field"
                />
              </div>

              {error && (
                <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center rounded-full bg-brand-950 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </div>

          <div className="mt-6 flex flex-col gap-3 text-sm text-brand-700 sm:flex-row sm:items-center sm:justify-between">
            <Link className="inline-flex items-center gap-2 font-semibold hover:text-brand-950" to="/contact">
              <Mail className="size-4" aria-hidden="true" />
              Trouble signing in?
            </Link>
            <Link className="font-semibold hover:text-brand-950" to="/register">
              Create an account
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

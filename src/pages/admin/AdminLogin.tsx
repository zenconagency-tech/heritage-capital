import { useState } from 'react'
import type { FormEvent } from 'react'
import { LockKeyhole, TriangleAlert } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Logo } from '../../components/Logo'
import { useAdminAuth } from '../../context/adminStore'
import { adminEnabled } from '../../services/adminApi'
import { AdminButton, StatusNote } from './AdminUi'

export function AdminLogin() {
  const { session, signIn } = useAdminAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (session) {
    return <Navigate to="/admin" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setError(null)
    setSubmitting(true)
    const result = await signIn(String(data.get('email') ?? ''), String(data.get('password') ?? ''))
    setSubmitting(false)
    if (result.ok) {
      navigate('/admin', { replace: true })
    } else {
      setError(result.error ?? 'Sign in failed.')
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-brand-950">
      <div className="container-page flex h-16 items-center">
        <Logo light />
      </div>
      <div className="container-page flex flex-1 items-center justify-center py-10 sm:py-16">
        <div className="w-full max-w-md">
          <div className="rounded-3xl bg-white p-6 shadow-soft sm:p-10">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              <LockKeyhole className="size-6" aria-hidden="true" />
            </span>
            <h1 className="mt-6 text-2xl font-semibold text-brand-950">Admin access</h1>
            <p className="mt-2 text-sm leading-7 text-brand-600">
              Manage site content, rates, products, and members.
            </p>

            {!adminEnabled && (
              <div className="mt-6">
                <StatusNote tone="info">
                  Admin is disabled in this build. Set <code>VITE_ENABLE_ADMIN=true</code> at build
                  time, then restart the dev server or redeploy. The Supabase and admin credentials
                  are server-side secrets — see the README and <code>.env.example</code>.
                </StatusNote>
              </div>
            )}

            <form className="mt-8 grid gap-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-brand-800">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  autoFocus
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-brand-800">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="input-field"
                />
              </div>

              {error && (
                <p role="alert" className="flex items-start gap-2 rounded-2xl bg-red-50 p-4 text-sm text-red-700">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {error}
                </p>
              )}

              <AdminButton type="submit" disabled={submitting || !adminEnabled}>
                {submitting ? 'Signing in…' : 'Sign in'}
              </AdminButton>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

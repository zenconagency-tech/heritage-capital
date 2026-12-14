import { ArrowLeftRight, Coins, CreditCard, History, LayoutDashboard, LogOut, PiggyBank, Users, UsersRound } from 'lucide-react'
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom'
import { Logo } from '../../components/Logo'
import { useAdminAuth } from '../../context/adminStore'
import { adminEnabled } from '../../services/adminApi'

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/content', label: 'Content', icon: ArrowLeftRight, end: false },
  { to: '/admin/rates', label: 'Rates', icon: PiggyBank, end: false },
  { to: '/admin/products', label: 'Products', icon: UsersRound, end: false },
  { to: '/admin/invest', label: 'Crypto wallet', icon: Coins, end: false },
  { to: '/admin/transactions', label: 'Transactions', icon: History, end: false },
  { to: '/admin/cards', label: 'Cards', icon: CreditCard, end: false },
  { to: '/admin/members', label: 'Members', icon: Users, end: false },
]

export function AdminLayout() {
  const { session, loading, signOut } = useAdminAuth()

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-brand-50">
        <p className="text-sm font-semibold text-brand-600">Loading admin…</p>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/admin/login" replace />
  }

  return (
    <div className="flex min-h-screen flex-col bg-sand-50">
      <header className="sticky top-0 z-40 border-b border-brand-100 bg-white">
        <div className="container-page flex h-16 items-center justify-between gap-3">
          <Logo />
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/"
              className="hidden rounded-full px-4 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 sm:inline-flex"
            >
              View site
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 rounded-full border border-brand-200 px-3 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 sm:px-4"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
        <nav
          className="container-page no-scrollbar flex gap-1 overflow-x-auto pb-3"
          aria-label="Admin navigation"
        >
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-colors sm:px-4 ${
                  isActive ? 'bg-brand-950 text-white' : 'text-brand-700 hover:bg-brand-50'
                }`
              }
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="container-page flex-1 py-6 sm:py-10">
        {!adminEnabled && (
          <p className="mb-6 rounded-2xl bg-gold-50 px-4 py-3 text-sm text-brand-700">
            Admin backend not configured — changes cannot be saved yet. See .env.example.
          </p>
        )}
        <Outlet />
      </main>
    </div>
  )
}

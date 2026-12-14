import { ArrowLeftRight, Coins, CreditCard, History, PiggyBank, Users, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAdminAuth } from '../../context/adminStore'
import { adminEnabled } from '../../services/adminApi'

const sections = [
  { to: '/admin/content', title: 'Site content', description: 'Phone, email, address, hours, and routing details.', icon: ArrowLeftRight },
  { to: '/admin/rates', title: 'Rates', description: 'Featured rate cards and the full rate table.', icon: PiggyBank },
  { to: '/admin/products', title: 'Products', description: 'Services and account, loan, and wealth products.', icon: UsersRound },
  { to: '/admin/invest', title: 'Crypto wallet', description: 'Crypto assets attached to each member wallet.', icon: Coins },
  { to: '/admin/transactions', title: 'Transactions', description: 'Each member\'s transaction history.', icon: History },
  { to: '/admin/cards', title: 'Cards', description: 'Card pricing, issuance, and member card records.', icon: CreditCard },
  { to: '/admin/members', title: 'Members', description: 'Member accounts created from the sign-in flow.', icon: Users },
]

export function AdminDashboard() {
  const { session } = useAdminAuth()

  return (
    <div>
      <div className="surface-card p-6 sm:p-8">
        <p className="eyebrow">Admin dashboard</p>
        <h1 className="mt-2 text-2xl font-semibold break-words text-brand-950 sm:text-3xl">
          Welcome back{session?.email ? `, ${session.email}` : ''}.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-brand-600">
          Changes you make here are published to the live site immediately. The public site renders
          instantly from static defaults and hydrates from the backend when it is enabled.
        </p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
          Backend: {adminEnabled ? 'Connected' : 'Not configured'}
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {sections.map(({ to, title, description, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="surface-card group p-5 transition-all hover:-translate-y-1 hover:border-brand-300 sm:p-7"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              <Icon className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-semibold text-brand-950">{title}</h2>
            <p className="mt-2 text-sm leading-7 text-brand-600">{description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}

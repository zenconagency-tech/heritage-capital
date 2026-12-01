import { useEffect, useState } from 'react'
import { LogOut, TriangleAlert, TrendingUp, Wallet } from 'lucide-react'
import { Button } from '../components/Button'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { useAuth } from '../context/authStore'
import { useCurrency } from '../context/currencyStore'
import { fallbackQuotes } from '../data/investments'
import { fetchMemberInvestments, fetchMemberStatus } from '../services/contentApi'
import type { MemberInvestment, MemberStatus } from '../services/contentApi'

const cashAccounts = [
  { name: 'Heritage Everyday Checking', type: 'Checking', balanceUsd: 8420.55 },
  { name: 'Heritage High-Yield Savings', type: 'Savings', balanceUsd: 32410.18 },
  { name: '12-Month Certificate', type: 'Certificate', balanceUsd: 15000 },
]

function priceFor(symbol: string) {
  return fallbackQuotes.find((quote) => quote.symbol === symbol)?.priceUsd ?? 0
}

type HoldingView = MemberInvestment & { price: number; value: number; gain: number }

export function Dashboard() {
  const { session, signOut } = useAuth()
  const { format } = useCurrency()
  const [investments, setInvestments] = useState<MemberInvestment[]>([])
  const [status, setStatus] = useState<MemberStatus>({
    irsHold: false,
    suspended: false,
    status: 'pending',
    accountNumber: null,
    routingNumber: null,
  })
  const [loading, setLoading] = useState(true)

  const email = session?.email ?? ''

  useEffect(() => {
    let active = true
    fetchMemberInvestments(email).then((items) => {
      if (!active) return
      setInvestments(items)
      setLoading(false)
    })
    fetchMemberStatus(email).then((memberStatus) => {
      if (!active) return
      setStatus(memberStatus)
    })
    return () => {
      active = false
    }
  }, [email])

  const handle = session?.email?.split('@')[0] ?? 'member'

  const holdings: HoldingView[] = investments.map((holding) => {
    const price = priceFor(holding.symbol)
    const value = price * holding.units
    return { ...holding, price, value, gain: value - holding.costBasisUsd }
  })

  const cashUsd = cashAccounts.reduce((sum, account) => sum + account.balanceUsd, 0)
  const investmentsUsd = holdings.reduce((sum, holding) => sum + holding.value, 0)
  const totalUsd = cashUsd + investmentsUsd

  const summary = [
    { label: 'Total balance', value: totalUsd, icon: Wallet },
    { label: 'Cash accounts', value: cashUsd, icon: Wallet },
    { label: 'Investments', value: investmentsUsd, icon: TrendingUp },
  ]

  return (
    <>
      <PageHero
        eyebrow="Member dashboard"
        title={`Welcome back, ${handle}.`}
        description="Your accounts and holdings at a glance, updated in your selected currency."
        crumb="Dashboard"
      >
        <Button to="/contact" showArrow>
          Talk to a specialist
        </Button>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-2 rounded-full border border-brand-300 bg-white px-5 py-3 text-sm font-semibold text-brand-950 transition-colors hover:border-brand-600 hover:bg-brand-50"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Sign out
        </button>
      </PageHero>

      {(status.status === 'pending' || status.status === 'rejected' || status.irsHold) && (
        <div className="container-page pt-8">
          <div className="grid gap-4">
            {status.status === 'pending' && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-gold-200 bg-gold-50 px-5 py-4 text-sm text-brand-800"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-gold-600" aria-hidden="true" />
                <span>
                  <strong>Application pending.</strong> Your account application is under review. You'll
                  be able to use your accounts once it's approved.
                </span>
              </div>
            )}
            {status.status === 'rejected' && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>
                  <strong>Application rejected.</strong> Your account application was not approved. Please
                  contact support for more information.
                </span>
              </div>
            )}
            {status.irsHold && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-gold-200 bg-gold-50 px-5 py-4 text-sm text-brand-800"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-gold-600" aria-hidden="true" />
                <span>
                  <strong>Account under IRS review.</strong> Your account is currently under a regulatory
                  review hold. Please contact support for more information.
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      <section className="container-page py-16 sm:py-20">
        <div className="grid gap-5 sm:grid-cols-3">
          {summary.map(({ label, value, icon: Icon }) => (
            <div key={label} className="surface-card p-6">
              <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
                {label}
              </p>
              <p className="mt-1 font-display text-3xl font-semibold text-brand-950">{format(value)}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="surface-card p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
              Account number
            </p>
            <p className="mt-2 font-mono text-lg font-semibold text-brand-950">
              {status.accountNumber ?? '—'}
            </p>
          </div>
          <div className="surface-card p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
              Routing number
            </p>
            <p className="mt-2 font-mono text-lg font-semibold text-brand-950">
              {status.routingNumber ?? '—'}
            </p>
          </div>
        </div>
      </section>

      <section className="bg-sand-50 py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading eyebrow="Cash accounts" title="Where your cash lives." />
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {cashAccounts.map((account) => (
              <div key={account.name} className="surface-card p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
                  {account.type}
                </p>
                <h3 className="mt-2 text-lg font-semibold text-brand-950">{account.name}</h3>
                <p className="mt-4 font-display text-2xl font-semibold text-brand-950">
                  {format(account.balanceUsd)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16 sm:py-20">
        <SectionHeading
          eyebrow="Investments"
          title="Your holdings."
          description="Values update with the latest market data converted to your selected currency."
        />
        <div className="surface-card mt-8 overflow-hidden">
          {loading ? (
            <p className="px-6 py-10 text-center text-sm font-semibold text-brand-600">
              Loading holdings…
            </p>
          ) : holdings.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-semibold text-brand-600">No investments yet.</p>
              <p className="mt-1 text-xs text-brand-500">
                They'll appear here once they're added to your account.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
                  <tr>
                    <th scope="col" className="px-6 py-4">Asset</th>
                    <th scope="col" className="px-6 py-4">Units</th>
                    <th scope="col" className="px-6 py-4">Price</th>
                    <th scope="col" className="px-6 py-4">Value</th>
                    <th scope="col" className="px-6 py-4">Gain / loss</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-100">
                  {holdings.map((holding) => (
                    <tr key={holding.id} className="transition-colors hover:bg-sand-50">
                      <th scope="row" className="px-6 py-4">
                        <span className="block font-semibold text-brand-950">{holding.name}</span>
                        <span className="block text-xs text-brand-500">{holding.symbol}</span>
                      </th>
                      <td className="px-6 py-4 text-brand-700">{holding.units}</td>
                      <td className="px-6 py-4 text-brand-700">{format(holding.price)}</td>
                      <td className="px-6 py-4 font-semibold text-brand-950">{format(holding.value)}</td>
                      <td
                        className={`px-6 py-4 font-semibold ${
                          holding.gain >= 0 ? 'text-brand-600' : 'text-red-600'
                        }`}
                      >
                        {holding.gain >= 0 ? '+' : '−'}
                        {format(Math.abs(holding.gain))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

import { LogOut, TrendingUp, Wallet } from 'lucide-react'
import { Button } from '../components/Button'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { useAuth } from '../context/authStore'
import { useCurrency } from '../context/currencyStore'
import { demoQuotes, portfolioHoldings } from '../data/investments'

const cashAccounts = [
  { name: 'Heritage Everyday Checking', type: 'Checking', balanceUsd: 8420.55 },
  { name: 'Heritage High-Yield Savings', type: 'Savings', balanceUsd: 32410.18 },
  { name: '12-Month Certificate', type: 'Certificate', balanceUsd: 15000 },
]

function priceFor(symbol: string) {
  return demoQuotes.find((quote) => quote.symbol === symbol)?.priceUsd ?? 0
}

export function Dashboard() {
  const { session, signOut } = useAuth()
  const { format } = useCurrency()

  const handle = session?.email?.split('@')[0] ?? 'member'

  const holdings = portfolioHoldings.map((holding) => {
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
        description="A demo view of your accounts and holdings. All balances and values are illustrative."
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
          description="Values update with the demo market feed converted to your selected currency."
        />
        <div className="surface-card mt-8 overflow-hidden">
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
                  <tr key={holding.symbol} className="transition-colors hover:bg-sand-50">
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
        </div>
        <p className="mt-6 text-xs leading-5 text-brand-500">
          Demo dashboard only. No real accounts, deposits, or trades exist. Figures are illustrative
          and do not constitute an offer.
        </p>
      </section>
    </>
  )
}

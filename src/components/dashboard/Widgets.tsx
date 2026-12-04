import { useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Headset, LifeBuoy, MessageCircle } from 'lucide-react'
import { useDashboard } from './context'
import type { Transaction } from './context'
import { cn } from './utils'

function TransactionIcon({ transaction }: { transaction: Transaction }) {
  const credit = transaction.type === 'credit'
  return (
    <span
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full',
        credit
          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300'
          : 'bg-rose-50 text-rose-500 dark:bg-rose-500/15 dark:text-rose-300',
      )}
    >
      {credit ? (
        <ArrowDownLeft className="size-5" aria-hidden="true" />
      ) : (
        <ArrowUpRight className="size-5" aria-hidden="true" />
      )}
    </span>
  )
}

export function RecentTransactions() {
  const { transactions, money, dateLabel, navigate } = useDashboard()

  return (
    <section className="rounded-3xl border border-brand-100/80 bg-white/80 p-6 shadow-card backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-brand-950 dark:text-white">Recent activity</h2>
        <button
          type="button"
          onClick={() => navigate('transfers')}
          className="text-xs font-semibold text-brand-600 hover:text-brand-800 dark:text-brand-300 dark:hover:text-white"
        >
          View all
        </button>
      </div>

      <ul className="mt-4 space-y-1">
        {transactions.slice(0, 6).map((transaction) => {
          const credit = transaction.type === 'credit'
          return (
            <li key={transaction.id} className="flex items-center gap-3 rounded-xl px-1 py-2.5 transition hover:bg-brand-50/60 dark:hover:bg-white/5">
              <TransactionIcon transaction={transaction} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-brand-950 dark:text-white">{transaction.name}</p>
                <p className="text-xs text-brand-400 dark:text-slate-400">
                  {transaction.category} · {dateLabel(transaction.date)}
                </p>
              </div>
              <div className="text-right">
                <p
                  className={cn(
                    'text-sm font-semibold',
                    credit ? 'text-emerald-600 dark:text-emerald-400' : 'text-brand-950 dark:text-white',
                  )}
                >
                  {credit ? '+' : '−'}
                  {money(transaction.amount)}
                </p>
                {transaction.status === 'pending' && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-gold-600 dark:text-gold-300">
                    Pending
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function AccountStatistics() {
  const { transactions, money } = useDashboard()
  const limit = 50000
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const dailyVolume = transactions
    .filter((transaction) => now - new Date(transaction.date).getTime() < 24 * 60 * 60 * 1000)
    .reduce((sum, transaction) => sum + transaction.amount, 0)
  const totalVolume = transactions.reduce((sum, transaction) => sum + transaction.amount, 0)
  const pending = transactions.filter((transaction) => transaction.status === 'pending').length
  const used = Math.min(100, (dailyVolume / limit) * 100)

  return (
    <section className="rounded-3xl border border-brand-100/80 bg-white/80 p-6 shadow-card backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
      <h2 className="font-display text-xl font-semibold text-brand-950 dark:text-white">Account statistics</h2>

      <div className="mt-4 space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-brand-500 dark:text-slate-400">Transaction limit</span>
            <span className="font-semibold text-brand-950 dark:text-white">
              {money(dailyVolume)} / {money(limit)}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-brand-50 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-gold-300 to-gold-500 transition-all duration-500"
              style={{ width: `${used}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-3 dark:bg-white/5">
          <span className="text-xs font-medium text-brand-500 dark:text-slate-400">Pending transactions</span>
          <span className="text-sm font-semibold text-brand-950 dark:text-white">{pending}</span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-3 dark:bg-white/5">
          <span className="text-xs font-medium text-brand-500 dark:text-slate-400">Total volume</span>
          <span className="text-sm font-semibold text-brand-950 dark:text-white">{money(totalVolume)}</span>
        </div>
      </div>
    </section>
  )
}

export function NeedAssistance() {
  const { setChatOpen, navigate } = useDashboard()

  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-950 to-[#050d16] p-5 text-white shadow-[0_24px_60px_-30px_rgba(10,27,40,0.9)]">
      <div
        className="pointer-events-none absolute -top-10 -right-8 size-40 rounded-full bg-gold-400/20 blur-2xl"
        aria-hidden="true"
      />
      <span className="grid size-11 place-items-center rounded-xl bg-white/10 text-gold-300">
        <Headset className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-base font-semibold">Need assistance?</h2>
      <p className="mt-1 text-sm leading-6 text-brand-100/80">
        Our team is online around the clock. Start a secure chat and we'll help right away.
      </p>
      <button
        type="button"
        onClick={() => setChatOpen(true)}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-brand-950 transition hover:bg-gold-300"
      >
        <MessageCircle className="size-4" aria-hidden="true" />
        Start Live Chat
      </button>
      <button
        type="button"
        onClick={() => navigate('support')}
        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
      >
        <LifeBuoy className="size-4" aria-hidden="true" />
        Visit support center
      </button>
    </section>
  )
}

export function RightWidgets() {
  return (
    <aside className="space-y-6">
      <RecentTransactions />
      <AccountStatistics />
      <NeedAssistance />
    </aside>
  )
}

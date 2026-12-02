import { useState } from 'react'
import {
  Activity,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronRight,
  CreditCard,
  Eye,
  EyeOff,
  HandCoins,
  Landmark,
  Plus,
  ReceiptText,
  Send,
  Snowflake,
  Wallet,
  Wifi,
} from 'lucide-react'
import { useDashboard } from './context'
import type { CardRecord, Transaction } from './context'
import { cn, Donut, Sparkline, ZelleMark } from './ui'

type MonthBucket = {
  key: string
  deposits: number
  expenses: number
  volume: number
  balance: number
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}`
}

function monthStart(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1)
}

function buildMonthlyBuckets(transactions: Transaction[], months = 9): MonthBucket[] {
  const now = new Date()
  const buckets: MonthBucket[] = []
  for (let index = months - 1; index >= 0; index -= 1) {
    const date = monthStart(now, -index)
    buckets.push({
      key: monthKey(date),
      deposits: 0,
      expenses: 0,
      volume: 0,
      balance: 0,
    })
  }

  const completed = transactions.filter((transaction) => transaction.status === 'completed')
  const windowStart = monthStart(now, -(months - 1))

  for (const transaction of completed) {
    const date = new Date(transaction.date)
    const bucket = buckets.find((item) => item.key === monthKey(date))
    if (!bucket) continue
    if (transaction.type === 'credit') bucket.deposits += transaction.amount
    else bucket.expenses += transaction.amount
    bucket.volume += transaction.amount
  }

  let balance = completed
    .filter((transaction) => new Date(transaction.date) < windowStart)
    .reduce((sum, transaction) => sum + (transaction.type === 'credit' ? transaction.amount : -transaction.amount), 0)
  for (const bucket of buckets) {
    balance += bucket.deposits - bucket.expenses
    bucket.balance = balance
  }

  return buckets
}

function percentChange(current: number, previous: number) {
  if (previous <= 0) return current > 0 ? 100 : null
  return ((current - previous) / previous) * 100
}

function formatPercent(value: number | null) {
  if (value === null) return '—'
  return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`
}

function SummaryCards() {
  const { fiat, cryptoTotal, money, transactions } = useDashboard()
  const buckets = buildMonthlyBuckets(transactions)
  const current = buckets[buckets.length - 1]
  const previous = buckets.length > 1 ? buckets[buckets.length - 2] : null
  const previousBalance = previous?.balance ?? 0

  const balanceDelta = percentChange(fiat, previousBalance)
  const depositsDelta = percentChange(current.deposits, previous?.deposits ?? 0)
  const expensesDelta = percentChange(current.expenses, previous?.expenses ?? 0)
  const volumeDelta = percentChange(current.volume, previous?.volume ?? 0)

  const cards = [
    {
      label: 'Available Balance',
      value: money(fiat),
      note: `${money(fiat + cryptoTotal)} total portfolio`,
      delta: formatPercent(balanceDelta),
      up: balanceDelta === null || balanceDelta >= 0,
      icon: Wallet,
      stroke: '#b98f34',
      fill: 'rgba(185,143,52,0.16)',
      spark: buckets.map((bucket) => bucket.balance),
      iconTone: 'bg-gold-100 text-gold-700 dark:bg-gold-400/15 dark:text-gold-200',
    },
    {
      label: 'Monthly Deposits',
      value: money(current.deposits),
      note: 'Incoming this month',
      delta: formatPercent(depositsDelta),
      up: depositsDelta === null || depositsDelta >= 0,
      icon: ArrowDownLeft,
      stroke: '#059669',
      fill: 'rgba(5,150,105,0.14)',
      spark: buckets.map((bucket) => bucket.deposits),
      iconTone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
    {
      label: 'Monthly Expenses',
      value: money(current.expenses),
      note: 'Outgoing this month',
      delta: formatPercent(expensesDelta),
      up: expensesDelta !== null && expensesDelta <= 0,
      icon: ArrowUpRight,
      stroke: '#e11d48',
      fill: 'rgba(225,29,72,0.12)',
      spark: buckets.map((bucket) => bucket.expenses),
      iconTone: 'bg-rose-50 text-rose-500 dark:bg-rose-500/15 dark:text-rose-300',
    },
    {
      label: 'Total Volume',
      value: money(current.volume),
      note: 'Processed this month',
      delta: formatPercent(volumeDelta),
      up: volumeDelta === null || volumeDelta >= 0,
      icon: Activity,
      stroke: '#2b5d7c',
      fill: 'rgba(43,93,124,0.16)',
      spark: buckets.map((bucket) => bucket.volume),
      iconTone: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200',
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, note, delta, up, icon: Icon, spark, stroke, fill, iconTone }) => (
        <article
          key={label}
          className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_18px_50px_-34px_rgba(10,27,40,0.4)] transition hover:-translate-y-0.5 hover:shadow-[0_24px_60px_-34px_rgba(10,27,40,0.55)] dark:border-white/10 dark:bg-[#0f1729]"
        >
          <div className="flex items-start justify-between">
            <span className={cn('grid size-10 place-items-center rounded-xl', iconTone)}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span
              className={cn(
                'rounded-full px-2 py-1 text-[11px] font-semibold',
                up
                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-500 dark:bg-rose-500/15 dark:text-rose-300',
              )}
            >
              {delta}
            </span>
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{value}</p>
          <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">{note}</p>
          <Sparkline data={spark} stroke={stroke} fill={fill} className="mt-3 h-10 w-full" />
        </article>
      ))}
    </div>
  )
}

function HeroCard() {
  const { displayName, accountMasked, fiat, holdings, cryptoTotal, money, openModal } = useDashboard()
  const walletSymbols = holdings.slice(0, 3).map((holding) => holding.symbol)

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c1f3a] via-[#0a2344] to-[#050d1c] p-6 text-white shadow-[0_30px_80px_-40px_rgba(10,27,40,0.9)] sm:p-8">
      <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-24 -right-24 size-72 rotate-45 rounded-[3rem] border border-gold-400/20" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-12 -right-10 size-56 rotate-45 rounded-[2.5rem] border border-gold-400/15" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-gold-400/10 blur-3xl" aria-hidden="true" />

      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300/80">Primary Account</p>
            <p className="mt-2 text-lg font-semibold text-white">{displayName}</p>
            <p className="mt-0.5 font-mono text-sm tracking-[0.18em] text-brand-100/70">{accountMasked}</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
            Active
          </span>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-brand-100/60">Fiat Balance</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight text-white">{money(fiat)}</p>
            <p className="mt-0.5 text-xs text-brand-100/50">USD · Available</p>
          </div>
          <div>
            <p className="text-xs font-medium text-brand-100/60">Crypto Wallet</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight text-white">{money(cryptoTotal)}</p>
            <p className="mt-0.5 text-xs text-brand-100/50">
              {walletSymbols.length > 0 ? `${walletSymbols.join(' · ')} · Multi-asset custody` : 'No crypto assets yet'}
            </p>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-brand-100/60">Total Portfolio</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight text-gold-300 drop-shadow-[0_0_26px_rgba(207,170,82,0.55)]">
              {money(fiat + cryptoTotal)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openModal('send')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-950 transition hover:bg-gold-100"
            >
              <Send className="size-4" aria-hidden="true" />
              Send Money
            </button>
            <button
              type="button"
              onClick={() => openModal('add')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add Money
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function QuickActions() {
  const { openModal } = useDashboard()

  const actions = [
    { label: 'Transfer', icon: ArrowLeftRight, onClick: () => openModal('transfer') },
    { label: 'Pay Bills', icon: ReceiptText, onClick: () => openModal('paybill') },
    { label: 'Request', icon: HandCoins, onClick: () => openModal('request') },
    { label: 'Bank Details', icon: Landmark, onClick: () => openModal('bank') },
  ]

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_18px_50px_-34px_rgba(10,27,40,0.4)] dark:border-white/10 dark:bg-[#0f1729]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Quick Actions</h2>
        <span className="text-[11px] text-slate-400 dark:text-slate-500">One tap to get moving</span>
      </div>
      <div className="mt-5 grid grid-cols-5 gap-2">
        {actions.map(({ label, icon: Icon, onClick }) => (
          <button key={label} type="button" onClick={onClick} className="group flex flex-col items-center gap-2">
            <span className="grid size-12 place-items-center rounded-full border border-slate-200 bg-slate-50 text-brand-800 transition group-hover:-translate-y-0.5 group-hover:border-brand-300 group-hover:bg-brand-50 dark:border-white/10 dark:bg-white/5 dark:text-brand-200 dark:group-hover:border-brand-400/40">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="text-center text-[11px] font-medium text-slate-600 dark:text-slate-300">{label}</span>
          </button>
        ))}
        <button type="button" onClick={() => openModal('zelle')} className="group flex flex-col items-center gap-2">
          <span className="grid size-12 place-items-center rounded-full bg-[#6D1ED4] text-white shadow-[0_10px_24px_-10px_rgba(109,30,212,0.8)] transition group-hover:-translate-y-0.5 group-hover:bg-[#5a15b0]">
            <ZelleMark className="size-12 text-[18px]" />
          </span>
          <span className="text-center text-[11px] font-semibold text-[#6D1ED4] dark:text-[#c4a3ff]">Zelle</span>
        </button>
      </div>
    </section>
  )
}

function PortfolioCard() {
  const { fiat, cryptoTotal, holdings, money } = useDashboard()
  const total = fiat + cryptoTotal || 1
  const fiatPct = (fiat / total) * 100
  const cryptoPct = (cryptoTotal / total) * 100

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_18px_50px_-34px_rgba(10,27,40,0.4)] dark:border-white/10 dark:bg-[#0f1729]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Portfolio Breakdown</h2>
        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-white/10 dark:text-slate-300">
          Live
        </span>
      </div>

      <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
        <Donut
          segments={[
            { label: 'Fiat', value: fiat, color: '#b98f34' },
            { label: 'Crypto', value: cryptoTotal, color: '#2b5d7c' },
          ]}
          size={168}
          thickness={20}
        >
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Total</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{money(total)}</p>
          </div>
        </Donut>

        <div className="w-full space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-white/5">
            <span className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="size-2.5 rounded-full bg-gold-400" aria-hidden="true" />
              Fiat
            </span>
            <span className="text-right">
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">{money(fiat)}</span>
              <span className="block text-[11px] text-slate-400">{fiatPct.toFixed(1)}%</span>
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-white/5">
            <span className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="size-2.5 rounded-full bg-brand-500" aria-hidden="true" />
              Crypto
              {holdings.length > 0 && (
                <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                  {holdings.length}
                </span>
              )}
            </span>
            <span className="text-right">
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">{money(cryptoTotal)}</span>
              <span className="block text-[11px] text-slate-400">{cryptoPct.toFixed(1)}%</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

export function VirtualCard({ card }: { card: CardRecord }) {
  const [revealed, setRevealed] = useState(false)
  const { toggleFreeze } = useDashboard()
  const groups = card.number.replace(/(.{4})/g, '$1 ').trim()
  const masked = `•••• •••• •••• ${card.number.slice(-4)}`
  const gradient =
    card.tint === 'gold'
      ? 'from-[#8a6a2a] via-[#b98f34] to-[#6b4f1d]'
      : 'from-[#0c1f3a] via-[#0a2344] to-[#050d1c]'

  return (
    <div className={cn('relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-lg', gradient)}>
      <div className="pointer-events-none absolute -top-10 -right-10 size-40 rotate-45 rounded-3xl border border-white/15" aria-hidden="true" />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">Virtual</p>
          <p className="mt-1 text-sm font-semibold">{card.label}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            className="grid size-8 place-items-center rounded-lg bg-white/10 transition hover:bg-white/20"
            aria-label={revealed ? 'Hide card number' : 'Show card number'}
          >
            {revealed ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => toggleFreeze(card.id)}
            className={cn(
              'grid size-8 place-items-center rounded-lg transition',
              card.frozen ? 'bg-rose-500/90 text-white' : 'bg-white/10 hover:bg-white/20',
            )}
            aria-label={card.frozen ? 'Unfreeze card' : 'Freeze card'}
          >
            <Snowflake className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative mt-5 flex items-center gap-3">
        <span className="h-7 w-9 rounded-md bg-gradient-to-br from-gold-200 to-gold-500" aria-hidden="true" />
        <Wifi className="size-5 rotate-90 text-white/70" aria-hidden="true" />
      </div>

      <p className="relative mt-4 font-mono text-lg tracking-[0.14em]">{revealed ? groups : masked}</p>

      <div className="relative mt-4 flex items-end justify-between">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-wide text-white/50">Card holder</p>
          <p className="text-xs font-semibold uppercase tracking-wide">{card.holder}</p>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-semibold uppercase tracking-wide text-white/50">Expires</p>
          <p className="text-xs font-semibold">{card.expiry}</p>
        </div>
        <p className="text-sm font-bold tracking-wide">{card.network}</p>
      </div>

      {card.frozen && (
        <div className="absolute inset-0 grid place-items-center bg-slate-950/45 backdrop-blur-[1px]">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-900">
            <Snowflake className="size-3.5" aria-hidden="true" /> Frozen
          </span>
        </div>
      )}
    </div>
  )
}

function ActiveCards() {
  const { cards, navigate } = useDashboard()
  const card = cards[0]

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_18px_50px_-34px_rgba(10,27,40,0.4)] dark:border-white/10 dark:bg-[#0f1729]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Active Cards</h2>
        <button
          type="button"
          onClick={() => navigate('cards')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800 dark:text-brand-300 dark:hover:text-white"
        >
          Manage
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4">
        {card ? (
          <VirtualCard card={card} />
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center dark:border-white/15">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No cards yet</p>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-white/5">
        <span className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <CreditCard className="size-4" aria-hidden="true" />
          {cards.length} active {cards.length === 1 ? 'card' : 'cards'}
        </span>
        <button
          type="button"
          onClick={() => navigate('cards')}
          className="text-xs font-semibold text-brand-600 hover:text-brand-800 dark:text-brand-300 dark:hover:text-white"
        >
          View all
        </button>
      </div>
    </section>
  )
}

export function DashboardHome() {
  return (
    <div className="space-y-6">
      <SummaryCards />
      <HeroCard />
      <QuickActions />
      <div className="grid gap-6 lg:grid-cols-2">
        <PortfolioCard />
        <ActiveCards />
      </div>
    </div>
  )
}

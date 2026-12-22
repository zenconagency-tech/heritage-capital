import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  Building2,
  CheckCircle2,
  ChevronDown,
  Coins,
  CreditCard,
  Globe2,
  HandCoins,
  Landmark,
  LifeBuoy,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  ReceiptText,
  Send,
  ShieldCheck,
  Snowflake,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useDashboard } from './context'
import type { CardRecord, LoanApplication } from './context'
import { CryptoActions } from './CryptoActions'
import { Modal, ProgressBar, ZelleMark } from './ui'
import { cn } from './utils'
import { DashboardHome, VirtualCard } from './Main'

const currentYear = new Date().getFullYear()

const inputClass =
  'mt-2 w-full rounded-xl border border-brand-100 bg-white px-4 py-3 text-sm text-brand-950 outline-none transition placeholder:text-brand-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-brand-500 dark:focus:border-brand-400 dark:focus:ring-brand-500/30'

function Panel({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        'rounded-3xl border border-brand-100/80 bg-white/80 p-5 shadow-card backdrop-blur dark:border-white/10 dark:bg-white/[0.04]',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-brand-950 dark:text-white">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-brand-500 dark:text-brand-400">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-full transition-colors',
        on ? 'bg-emerald-500' : 'bg-brand-200 dark:bg-white/20',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform',
          on && 'translate-x-5',
        )}
      />
    </button>
  )
}

function ActivityList({ limit = 8 }: { limit?: number }) {
  const { transactions, money, dateLabel } = useDashboard()
  return (
    <ul className="mt-4 divide-y divide-brand-100/70 dark:divide-white/5">
      {transactions.slice(0, limit).map((transaction) => {
        const credit = transaction.type === 'credit'
        return (
          <li key={transaction.id} className="flex items-center gap-3 py-3">
            <span
              className={cn(
                'grid size-9 shrink-0 place-items-center rounded-full',
                credit
                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-brand-50 text-brand-500 dark:bg-white/10 dark:text-slate-300',
              )}
            >
              {credit ? <ArrowDownLeft className="size-4" aria-hidden="true" /> : <ArrowUpRight className="size-4" aria-hidden="true" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-brand-950 dark:text-white">{transaction.name}</p>
              <p className="text-[11px] text-brand-500 dark:text-brand-400">
                {transaction.category} · {dateLabel(transaction.date)}
              </p>
            </div>
            <div className="text-right">
              <p className={cn('text-sm font-semibold', credit ? 'text-emerald-600 dark:text-emerald-400' : 'text-brand-950 dark:text-white')}>
                {credit ? '+' : '−'}
                {money(transaction.amount)}
              </p>
              <p className="text-[10px] uppercase tracking-wide text-brand-400 dark:text-brand-500">{transaction.status}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function TransfersView() {
  const { openModal, money } = useDashboard()
  const tiles = [
    { label: 'Send money', desc: 'To anyone, instantly', icon: Send, modal: 'send' as const, tone: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200' },
    { label: 'Add money', desc: 'From linked accounts', icon: Banknote, modal: 'add' as const, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' },
    { label: 'Transfer', desc: 'Between banks', icon: ArrowLeftRight, modal: 'transfer' as const, tone: 'bg-gold-100 text-gold-700 dark:bg-gold-400/15 dark:text-gold-200' },
    { label: 'Request', desc: 'Ask for funds', icon: HandCoins, modal: 'request' as const, tone: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300' },
  ]

  return (
    <div className="space-y-6">
      <div className="hero-grid relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c1f3a] to-[#050d1c] p-6 text-white sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300/80">Move money</p>
        <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Send, receive and transfer with confidence.</h2>
        <p className="mt-2 max-w-xl text-sm text-brand-100/75">
          Domestic and international payments settle securely, with real-time status every step of the way.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={() => openModal('send')} className="inline-flex items-center gap-2 rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-brand-950 transition hover:bg-gold-300">
            <Send className="size-4" aria-hidden="true" /> New transfer
          </button>
          <button type="button" onClick={() => openModal('bank')} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
            <Landmark className="size-4" aria-hidden="true" /> Bank details
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(({ label, desc, icon: Icon, modal, tone }) => (
          <button
            key={label}
            type="button"
            onClick={() => openModal(modal)}
            className="group flex items-center gap-3 rounded-2xl border border-brand-100/80 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-300 dark:border-white/10 dark:bg-[#0f1729] dark:hover:border-brand-400/40"
          >
            <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl', tone)}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-brand-950 dark:text-white">{label}</span>
              <span className="block text-[11px] text-brand-500 dark:text-brand-400">{desc}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="Recent activity" subtitle="All incoming and outgoing movements">
          <ActivityList limit={10} />
        </Panel>
        <Panel title="Send again" subtitle="Your frequent recipients">
          <ul className="mt-4 space-y-2">
            {[
              { name: 'Skyline Studio', handle: 'billing@skyline.co', amount: 2400 },
              { name: 'Amara Cole', handle: 'amara@mail.com', amount: 850 },
              { name: 'Northwind Supply', handle: 'ap@northwind.io', amount: 5120 },
            ].map((person) => (
              <li key={person.name} className="flex items-center gap-3 rounded-xl bg-sand-50 px-3 py-2.5 dark:bg-white/5">
                <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand-700 to-brand-950 text-xs font-bold text-white">
                  {person.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-brand-950 dark:text-white">{person.name}</p>
                  <p className="truncate text-[11px] text-brand-500 dark:text-brand-400">{person.handle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('send')}
                  className="shrink-0 rounded-lg border border-brand-100 px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-white dark:border-white/10 dark:text-brand-200 dark:hover:bg-white/10"
                >
                  Send {money(person.amount)}
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

export function ZelleView() {
  const { openModal, transactions, money, dateLabel, email } = useDashboard()
  const zelleTransactions = transactions.filter((transaction) => transaction.category === 'Zelle')

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4a0f94] via-[#6D1ED4] to-[#3a0b75] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <ZelleMark className="size-16 text-4xl" />
            <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">Send money in minutes.</h2>
            <p className="mt-2 max-w-lg text-sm text-purple-100/85">
              Use Zelle to send directly to friends, family and businesses using just their email or U.S. mobile number.
            </p>
            <button
              type="button"
              onClick={() => openModal('zelle')}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#4a0f94] transition hover:bg-purple-50"
            >
              <Send className="size-4" aria-hidden="true" /> Send with Zelle
            </button>
          </div>
          <div className="grid w-full max-w-xs gap-2 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-purple-100/80">Enrolled contact</p>
            <p className="truncate text-sm font-semibold">{email || 'Add an email in Settings'}</p>
            <p className="flex items-center gap-1.5 text-[11px] text-emerald-300">
              <CheckCircle2 className="size-3.5" aria-hidden="true" /> Verified for Zelle
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel title="Send to a contact" subtitle="Tap to start a transfer">
          <ul className="mt-4 space-y-2">
            {[
              { name: 'Amara Cole', handle: 'amara@mail.com' },
              { name: 'Jordan Meyers', handle: '(415) 555-0182' },
              { name: 'Skyline Studio', handle: 'pay@skyline.co' },
              { name: 'Devon Park', handle: 'devon.park@mail.com' },
            ].map((contact) => (
              <li key={contact.name} className="flex items-center gap-3 rounded-xl bg-sand-50 px-3 py-2.5 dark:bg-white/5">
                <span className="grid size-9 place-items-center rounded-full bg-[#6D1ED4]/10 text-xs font-bold text-[#6D1ED4] dark:bg-[#6D1ED4]/30 dark:text-white">
                  {contact.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-brand-950 dark:text-white">{contact.name}</p>
                  <p className="truncate text-[11px] text-brand-500 dark:text-brand-400">{contact.handle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('zelle')}
                  className="shrink-0 rounded-lg bg-[#6D1ED4] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#5a15b0]"
                >
                  Send
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Zelle activity" subtitle="Recent Zelle transfers">
          {zelleTransactions.length === 0 ? (
            <p className="mt-6 text-sm text-brand-500 dark:text-brand-400">No Zelle transfers yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-brand-100/70 dark:divide-white/5">
              {zelleTransactions.map((transaction) => (
                <li key={transaction.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <ZelleMark className="size-9 text-xs" />
                    <div>
                      <p className="text-sm font-semibold text-brand-950 dark:text-white">{transaction.name}</p>
                      <p className="text-[11px] text-brand-500 dark:text-brand-400">{dateLabel(transaction.date)}</p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-brand-950 dark:text-white">
                    {transaction.type === 'credit' ? '+' : '−'}
                    {money(transaction.amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}

export function InternationalView() {
  const { openModal, money } = useDashboard()
  const corridors = [
    { country: 'Eurozone', code: 'EUR', rate: 0.92 },
    { country: 'United Kingdom', code: 'GBP', rate: 0.79 },
    { country: 'Canada', code: 'CAD', rate: 1.36 },
    { country: 'Japan', code: 'JPY', rate: 152.4 },
    { country: 'Australia', code: 'AUD', rate: 1.51 },
  ]

  return (
    <div className="space-y-6">
      <div className="hero-grid relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c1f3a] to-[#050d1c] p-6 text-white sm:p-8">
        <span className="grid size-12 place-items-center rounded-xl bg-white/10 text-gold-300">
          <Globe2 className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">Global payments, local expertise.</h2>
        <p className="mt-2 max-w-xl text-sm text-brand-100/75">
          Send wires to 130+ countries with transparent FX and tracking from initiation to settlement.
        </p>
        <button
          type="button"
          onClick={() => openModal('transfer')}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-brand-950 transition hover:bg-gold-300"
        >
          <ArrowLeftRight className="size-4" aria-hidden="true" /> Start international transfer
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Panel title="Today's FX rates" subtitle="Indicative mid-market rates in USD">
          <ul className="mt-4 divide-y divide-brand-100/70 dark:divide-white/5">
            {corridors.map((corridor) => (
              <li key={corridor.code} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-600 dark:bg-white/10 dark:text-slate-200">
                    {corridor.code}
                  </span>
                  <p className="text-sm font-semibold text-brand-950 dark:text-white">{corridor.country}</p>
                </div>
                <p className="text-sm font-semibold text-brand-950 dark:text-white">
                  1 USD = {corridor.rate} {corridor.code}
                </p>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-6">
          <Panel title="Fees & limits" subtitle="What to expect on a wire">
            <dl className="mt-4 space-y-3 text-sm">
              {[
                { label: 'Outgoing wire fee', value: money(25) },
                { label: 'Daily limit', value: money(250000) },
                { label: 'Cut-off time', value: '4:00 PM ET' },
                { label: 'Settlement', value: '1–3 business days' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-2.5 dark:bg-white/5">
                  <dt className="text-brand-500 dark:text-brand-400">{row.label}</dt>
                  <dd className="font-semibold text-brand-950 dark:text-white">{row.value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel title="Need a hand?" subtitle="Our FX desk can quote bespoke transfers.">
            <button
              type="button"
              onClick={() => openModal('transfer')}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 dark:bg-white dark:text-brand-950 dark:hover:bg-brand-100"
            >
              <Send className="size-4" aria-hidden="true" /> Request a quote
            </button>
          </Panel>
        </div>
      </div>
    </div>
  )
}

export function CardsView() {
  const { cards, applyCard, cardSettings, money, fiat } = useDashboard()
  const [applicationOpen, setApplicationOpen] = useState(false)
  const [label, setLabel] = useState('Virtual card')
  const [network, setNetwork] = useState<'VISA' | 'Mastercard'>('VISA')
  const [applicationError, setApplicationError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const fee = Math.round(cardSettings.issuanceFeeUsd * 100) / 100
  const canAfford = fee <= fiat + 0.005
  const applicationButtonLabel = cardSettings.cardsEnabled ? 'Apply for a card' : 'Applications paused'

  const openApplication = () => {
    setApplicationError('')
    setApplicationOpen(true)
  }

  const submitApplication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!cardSettings.cardsEnabled) {
      setApplicationError('Card applications are currently paused.')
      return
    }
    if (!canAfford) {
      setApplicationError(`You need ${money(fee)} in available balance to activate this card.`)
      return
    }
    setSubmitting(true)
    const result = await applyCard({ label, network })
    setSubmitting(false)
    if (!result.ok) {
      setApplicationError(result.error ?? 'Card application could not be completed.')
      return
    }
    setApplicationOpen(false)
    setLabel('Virtual card')
    setApplicationError('')
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {cards.map((card: CardRecord) => (
              <VirtualCard key={card.id} card={card} />
            ))}
            <button
              type="button"
              onClick={openApplication}
              disabled={!cardSettings.cardsEnabled}
              className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 text-brand-500 transition hover:border-brand-400 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:text-brand-400 dark:hover:border-brand-400/50 dark:hover:text-brand-200"
            >
              <span className="grid size-11 place-items-center rounded-full bg-brand-50 dark:bg-white/10">
                <Plus className="size-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold">{applicationButtonLabel}</span>
              <span className="text-[11px]">
                {cardSettings.cardsEnabled ? (fee > 0 ? `${money(fee)} activation fee` : 'Free issuance') : 'Check back soon'}
              </span>
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <Panel title="Apply for a card" subtitle="Virtual card issued instantly">
            <div className="mt-4 space-y-2 rounded-xl bg-sand-50 px-3.5 py-3 text-sm dark:bg-white/5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-brand-500 dark:text-brand-400">Card price</span>
                <span className="font-semibold text-brand-950 dark:text-white">{fee > 0 ? money(fee) : 'Free'}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-brand-500 dark:text-brand-400">Available balance</span>
                <span className="font-semibold text-brand-950 dark:text-white">{money(fiat)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-brand-100 pt-2 dark:border-white/10">
                <span className="text-brand-500 dark:text-brand-400">Balance after activation</span>
                <span className={cn('font-semibold', canAfford ? 'text-brand-950 dark:text-white' : 'text-rose-600')}>
                  {money(Math.max(0, fiat - fee))}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={openApplication}
              disabled={!cardSettings.cardsEnabled}
              className="mt-4 w-full rounded-xl bg-brand-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {applicationButtonLabel}
            </button>
            <p className="mt-3 text-[11px] leading-5 text-brand-500 dark:text-brand-400">{cardSettings.issuanceNote}</p>
          </Panel>
          <Panel title="Card controls" subtitle="Applies to your active card">
            <div className="mt-4 space-y-2">
              {[
                { label: 'Freeze card', icon: Snowflake, desc: 'Instantly block new charges' },
                { label: 'Contactless', icon: CreditCard, desc: 'Tap to pay enabled' },
                { label: 'Online payments', icon: ShieldCheck, desc: 'Secured with 3-D Secure' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-3 rounded-xl bg-sand-50 px-3.5 py-3 dark:bg-white/5">
                  <span className="grid size-8 place-items-center rounded-lg bg-white text-brand-600 shadow-sm dark:bg-white/10 dark:text-slate-200">
                    <item.icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-brand-950 dark:text-white">{item.label}</p>
                    <p className="text-[11px] text-brand-500 dark:text-brand-400">{item.desc}</p>
                  </div>
                  <CheckCircle2 className="size-4 text-emerald-500" aria-hidden="true" />
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Card benefits" subtitle="Included with every card">
            <ul className="mt-4 space-y-2 text-sm text-brand-600 dark:text-slate-300">
              {['No foreign transaction fees', 'Virtual cards for online spending', 'Real-time spend alerts', '24/7 fraud monitoring'].map((benefit) => (
                <li key={benefit} className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-gold-500" aria-hidden="true" />
                  {benefit}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <Modal open={applicationOpen} onClose={() => setApplicationOpen(false)} label="Apply for a card">
        <form onSubmit={submitApplication} className="p-6 sm:p-7">
          <h2 className="font-display text-xl font-semibold text-brand-950 dark:text-white">Apply for a card</h2>
          <p className="mt-1 text-sm text-brand-500 dark:text-brand-400">
            The activation price is charged to your available balance when the card is issued.
          </p>

          <div className="mt-5 grid gap-4">
            <div>
              <label htmlFor="card-label" className="block text-sm font-semibold text-brand-800 dark:text-slate-200">
                Card name
              </label>
              <input
                id="card-label"
                className={inputClass}
                value={label}
                maxLength={60}
                onChange={(event) => setLabel(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="card-network" className="block text-sm font-semibold text-brand-800 dark:text-slate-200">
                Card network
              </label>
              <select
                id="card-network"
                className={inputClass}
                value={network}
                onChange={(event) => setNetwork(event.target.value === 'Mastercard' ? 'Mastercard' : 'VISA')}
              >
                <option value="VISA">VISA</option>
                <option value="Mastercard">Mastercard</option>
              </select>
            </div>
          </div>

          <div className="mt-5 space-y-2 rounded-xl bg-sand-50 px-4 py-3 text-sm dark:bg-white/5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-brand-500 dark:text-brand-400">Activation price</span>
              <span className="font-semibold text-brand-950 dark:text-white">{fee > 0 ? money(fee) : 'Free'}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-brand-500 dark:text-brand-400">Available balance</span>
              <span className="font-semibold text-brand-950 dark:text-white">{money(fiat)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-brand-100 pt-2 dark:border-white/10">
              <span className="text-brand-500 dark:text-brand-400">Balance after activation</span>
              <span className={cn('font-semibold', canAfford ? 'text-brand-950 dark:text-white' : 'text-rose-600')}>
                {money(Math.max(0, fiat - fee))}
              </span>
            </div>
          </div>

          {!canAfford && (
            <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              Your available balance is below the card price.
            </p>
          )}
          {applicationError && (
            <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {applicationError}
            </p>
          )}

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setApplicationOpen(false)}
              className="rounded-xl border border-brand-200 px-4 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !cardSettings.cardsEnabled || !canAfford}
              className="rounded-xl bg-brand-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Activating…' : 'Apply and activate card'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

const cryptoTints: Record<string, string> = {
  BTC: 'from-[#f7931a] to-[#c26a00]',
  ETH: 'from-[#627eea] to-[#3949ab]',
  SOL: 'from-[#9945ff] to-[#14f195]',
  USDT: 'from-[#26a17b] to-[#1a7a5c]',
  USDC: 'from-[#2775ca] to-[#1a4f8a]',
  XRP: 'from-[#23292f] to-[#4a535c]',
  ADA: 'from-[#0033ad] to-[#001f66]',
  DOGE: 'from-[#c2a633] to-[#8a7422]',
  BNB: 'from-[#f3ba2f] to-[#b78b1f]',
  LTC: 'from-[#a6a9aa] to-[#6d7071]',
}

function tintFor(symbol: string) {
  return cryptoTints[symbol] ?? 'from-brand-700 to-brand-950'
}

export function CryptoView() {
  const { holdings, cryptoTotal, cryptoAmount, money, tradeCrypto, fiat, cryptoSettings, cards, navigate } =
    useDashboard()
  const [symbol, setSymbol] = useState('')
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [amount, setAmount] = useState('')
  const [fundingSource, setFundingSource] = useState<'balance' | 'card'>('balance')
  const [cardId, setCardId] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const activeSymbol = holdings.some((holding) => holding.symbol === symbol)
    ? symbol
    : holdings[0]?.symbol ?? ''
  const selected = holdings.find((holding) => holding.symbol === activeSymbol) ?? null
  const selectedValue = selected?.valueUsd ?? 0
  const walletSymbols = holdings.slice(0, 4).map((holding) => holding.symbol)
  const availableCards = cards.filter((card) => !card.frozen)
  const activeCard = availableCards.find((card) => card.id === cardId) ?? availableCards[0] ?? null
  const value = Number(amount)
  const safeValue = Number.isFinite(value) && value > 0 ? value : 0
  const cardFee =
    side === 'buy' && fundingSource === 'card'
      ? Math.round(((safeValue * cryptoSettings.cardFeePercent) / 100) * 100) / 100
      : 0
  const total = Math.round((safeValue + cardFee) * 100) / 100
  const tradePaused = side === 'buy' ? !cryptoSettings.buyEnabled : !cryptoSettings.sellEnabled
  const priceReady = Boolean(selected && selected.priceUsd > 0)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selected) {
      setError('No crypto assets are available to trade yet.')
      return
    }
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setError('Enter an amount greater than $0')
      return
    }
    if (!priceReady) {
      setError('Your advisor must set a current price for this asset before trading.')
      return
    }
    if (side === 'buy' && fundingSource === 'card' && !activeCard) {
      setError('Create or unfreeze a card before funding a purchase with a card.')
      return
    }
    setSubmitting(true)
    const result = await tradeCrypto({
      investmentId: selected.id,
      symbol: selected.symbol,
      side,
      amount: value,
      fundingSource: side === 'sell' ? 'balance' : fundingSource,
      cardLast4: activeCard?.number.slice(-4),
      cardBrand: activeCard?.network,
    })
    setSubmitting(false)
    if (!result.ok) {
      setError(result.error ?? 'Trade could not be completed')
      return
    }
    setError('')
    setAmount('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-brand-950 dark:text-white">Crypto wallet</h2>
          <p className="mt-1 text-sm text-brand-500 dark:text-brand-400">
            Buy, sell, send and receive supported assets from your custody wallet.
          </p>
        </div>
        <CryptoActions />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-100/80 bg-white p-5 dark:border-white/10 dark:bg-[#0f1729]">
          <p className="text-xs font-medium text-brand-500 dark:text-brand-400">Crypto wallet</p>
          <p className="mt-1 text-2xl font-semibold text-brand-950 dark:text-white">{money(cryptoTotal)}</p>
          <p className="mt-2 text-xs text-brand-500 dark:text-brand-400">
            {holdings.length} {holdings.length === 1 ? 'asset' : 'assets'} · Multi-asset custody
          </p>
        </div>
        <div className="rounded-2xl border border-brand-100/80 bg-white p-5 dark:border-white/10 dark:bg-[#0f1729]">
          <p className="text-xs font-medium text-brand-500 dark:text-brand-400">Wallet assets</p>
          <p className="mt-1 text-2xl font-semibold text-brand-950 dark:text-white">
            {walletSymbols.length > 0 ? walletSymbols.join(' · ') : '—'}
          </p>
          <p className="mt-2 text-xs text-brand-500 dark:text-brand-400">
            {holdings.length > walletSymbols.length ? `+${holdings.length - walletSymbols.length} more` : 'Managed by your advisor'}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-100/80 bg-white p-5 dark:border-white/10 dark:bg-[#0f1729]">
          <p className="text-xs font-medium text-brand-500 dark:text-brand-400">Cash available</p>
          <p className="mt-1 text-2xl font-semibold text-brand-950 dark:text-white">{money(fiat)}</p>
          <p className="mt-2 text-xs text-brand-500 dark:text-brand-400">Settled USD</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Your holdings" subtitle="Every crypto asset attached to your wallet">
          {holdings.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-2 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-brand-50 text-brand-400 dark:bg-white/10">
                <Wallet className="size-6" aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold text-brand-600 dark:text-slate-300">No crypto assets yet</p>
              <p className="text-xs text-brand-400">
                Your advisor can add assets, pricing and a receive address from the admin panel.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {holdings.map((holding) => (
                <li key={holding.id} className="flex items-center gap-3 rounded-xl border border-brand-100 px-4 py-3 dark:border-white/10">
                  <span className={cn('grid size-10 place-items-center rounded-full bg-gradient-to-br text-sm font-bold text-white', tintFor(holding.symbol))}>
                    {holding.symbol.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-brand-950 dark:text-white">{holding.name}</p>
                    <p className="text-[11px] text-brand-500 dark:text-brand-400">
                      {cryptoAmount(holding.units, holding.symbol)}
                      {holding.priceUsd > 0 ? ` · ${money(holding.priceUsd)} / ${holding.symbol}` : ''}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-brand-950 dark:text-white">{money(holding.valueUsd)}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-gold-50 px-3.5 py-3 text-xs text-gold-800 dark:bg-gold-400/10 dark:text-gold-200">
            <TrendingUp className="size-4 shrink-0" aria-hidden="true" />
            Wallet values and asset prices are managed by your Heritage advisor.
          </div>
        </Panel>

        <Panel title="Buy & sell" subtitle="Fund instantly with cash or a saved card">
          {holdings.length === 0 ? (
            <p className="mt-6 text-sm text-brand-500 dark:text-brand-400">
              There are no crypto assets to trade yet. Ask your advisor to add an asset and set its current price.
            </p>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {holdings.map((holding) => (
                  <button
                    key={holding.id}
                    type="button"
                    onClick={() => {
                      setSymbol(holding.symbol)
                      setError('')
                    }}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-sm font-semibold transition',
                      activeSymbol === holding.symbol
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-200'
                        : 'border-brand-100 text-brand-600 hover:bg-sand-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5',
                    )}
                  >
                    {holding.symbol}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(['buy', 'sell'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setSide(option)
                      setError('')
                    }}
                    className={cn(
                      'rounded-xl px-3 py-2.5 text-sm font-semibold capitalize transition',
                      side === option
                        ? option === 'buy'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-rose-500 text-white'
                        : 'bg-brand-50 text-brand-600 dark:bg-white/10 dark:text-slate-300',
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>

              {side === 'buy' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!cryptoSettings.allowBalanceFunding}
                    onClick={() => {
                      setFundingSource('balance')
                      setError('')
                    }}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40',
                      fundingSource === 'balance'
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-200'
                        : 'border-brand-100 text-brand-600 hover:bg-sand-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5',
                    )}
                  >
                    <Wallet className="size-3.5" aria-hidden="true" /> Account balance
                  </button>
                  <button
                    type="button"
                    disabled={!cryptoSettings.allowCardFunding}
                    onClick={() => {
                      setFundingSource('card')
                      setError('')
                    }}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40',
                      fundingSource === 'card'
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-200'
                        : 'border-brand-100 text-brand-600 hover:bg-sand-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5',
                    )}
                  >
                    <CreditCard className="size-3.5" aria-hidden="true" /> Debit / credit card
                  </button>
                </div>
              )}

              <label className="block">
                <span className="text-sm font-semibold text-brand-700 dark:text-slate-200">Amount (USD)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value)
                    setError('')
                  }}
                  placeholder="0.00"
                  className={inputClass}
                />
              </label>

              <div className="flex flex-wrap gap-1.5">
                {[100, 500, 1000].map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    onClick={() => {
                      setAmount(String(quick))
                      setError('')
                    }}
                    className="rounded-lg bg-brand-50 px-2.5 py-1.5 text-[11px] font-semibold text-brand-600 transition hover:bg-brand-100 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15"
                  >
                    {money(quick)}
                  </button>
                ))}
              </div>

              {side === 'buy' && fundingSource === 'card' && (
                <div>
                  {activeCard ? (
                    <label className="block">
                      <span className="text-sm font-semibold text-brand-700 dark:text-slate-200">Pay with</span>
                      <select
                        value={activeCard.id}
                        onChange={(event) => {
                          setCardId(event.target.value)
                          setError('')
                        }}
                        className={inputClass}
                      >
                        {availableCards.map((card) => (
                          <option key={card.id} value={card.id}>
                            {card.label} · {card.network} •••• {card.number.slice(-4)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <div className="rounded-xl border border-dashed border-brand-200 px-3.5 py-3 text-xs text-brand-500 dark:border-white/15 dark:text-brand-400">
                      <p>No active card is available.</p>
                      <button
                        type="button"
                        onClick={() => navigate('cards')}
                        className="mt-1 font-semibold text-brand-700 underline underline-offset-2 dark:text-brand-200"
                      >
                        Create or unfreeze a card
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5 rounded-xl bg-sand-50 px-3.5 py-3 text-xs text-brand-500 dark:bg-white/5 dark:text-brand-400">
                <div className="flex items-center justify-between">
                  <span>Asset price</span>
                  <span className="font-semibold text-brand-800 dark:text-slate-200">
                    {selected && selected.priceUsd > 0 ? `${money(selected.priceUsd)} / ${selected.symbol}` : 'Unavailable'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{side === 'buy' ? 'Purchase value' : 'Available to sell'}</span>
                  <span className="font-semibold text-brand-800 dark:text-slate-200">
                    {side === 'buy' ? money(safeValue) : money(selectedValue)}
                  </span>
                </div>
                {side === 'buy' && fundingSource === 'card' && (
                  <div className="flex items-center justify-between">
                    <span>Card fee ({cryptoSettings.cardFeePercent}%)</span>
                    <span className="font-semibold text-brand-800 dark:text-slate-200">{money(cardFee)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-brand-100 pt-1.5 dark:border-white/10">
                  <span className="font-semibold text-brand-700 dark:text-slate-200">
                    {side === 'buy' ? (fundingSource === 'card' ? 'Total charged' : 'Total from balance') : 'Proceeds to balance'}
                  </span>
                  <span className="font-bold text-brand-950 dark:text-white">
                    {side === 'buy' ? money(total) : money(safeValue)}
                  </span>
                </div>
              </div>

              {!priceReady && (
                <p className="text-xs font-medium text-gold-600 dark:text-gold-300">
                  Your advisor must set a current price for this asset before trading.
                </p>
              )}
              {tradePaused && (
                <p className="text-xs font-medium text-gold-600 dark:text-gold-300">
                  {side === 'buy' ? 'Crypto purchases are currently paused.' : 'Crypto sales are currently paused.'}
                </p>
              )}
              {side === 'buy' && fundingSource === 'card' && cryptoSettings.cardFeePercent > 0 && !tradePaused && (
                <p className="text-[11px] text-brand-400">
                  A {cryptoSettings.cardFeePercent}% card processing fee is included in the total. Your card is charged once.
                </p>
              )}
              {error && <p className="text-xs font-medium text-rose-500">{error}</p>}

              <button
                type="submit"
                disabled={submitting || tradePaused || !selected || !priceReady}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-brand-950 dark:hover:bg-brand-100"
              >
                <Coins className="size-4" aria-hidden="true" />
                {submitting
                  ? 'Processing…'
                  : `${side === 'buy' ? 'Buy' : 'Sell'} ${selected?.symbol}${side === 'buy' && fundingSource === 'card' ? ' with card' : ''}`}
              </button>

              <p className="text-[11px] leading-relaxed text-brand-400">{cryptoSettings.tradeConfirmationNote}</p>
            </form>
          )}
        </Panel>
      </div>
    </div>
  )
}

function LoanRow({ loan }: { loan: LoanApplication }) {
  const { money, dateLabel } = useDashboard()
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-brand-100 px-4 py-3 dark:border-white/10">
      <div>
        <p className="text-sm font-semibold text-brand-950 dark:text-white">{loan.purpose}</p>
        <p className="text-[11px] text-brand-500 dark:text-brand-400">
          {loan.term} · {dateLabel(loan.createdAt)}
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold text-brand-950 dark:text-white">{money(loan.amount)}</p>
        <span
          className={cn(
            'text-[10px] font-semibold uppercase tracking-wide',
            loan.status === 'approved' ? 'text-emerald-600 dark:text-emerald-400' : 'text-gold-600 dark:text-gold-300',
          )}
        >
          {loan.status}
        </span>
      </div>
    </li>
  )
}

export function LoansView() {
  const { loans, applyLoan, money } = useDashboard()
  const [amount, setAmount] = useState('')
  const [purpose, setPurpose] = useState('Business expansion')
  const [term, setTerm] = useState('24 months')
  const [error, setError] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = Number(amount)
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setError('Enter a loan amount greater than $0')
      return
    }
    if (value > 500000) {
      setError('Maximum request is $500,000')
      return
    }
    applyLoan({ amount: value, purpose, term })
    setAmount('')
    setError('')
  }

  const approved = loans.filter((loan) => loan.status === 'approved').reduce((sum, loan) => sum + loan.amount, 0)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-100/80 bg-white p-5 dark:border-white/10 dark:bg-[#0f1729]">
          <p className="text-xs font-medium text-brand-500 dark:text-brand-400">Pre-approved credit</p>
          <p className="mt-1 text-2xl font-semibold text-brand-950 dark:text-white">{money(150000)}</p>
          <ProgressBar value={42} tone="gold" />
          <p className="mt-2 text-[11px] text-brand-400">Based on account history</p>
        </div>
        <div className="rounded-2xl border border-brand-100/80 bg-white p-5 dark:border-white/10 dark:bg-[#0f1729]">
          <p className="text-xs font-medium text-brand-500 dark:text-brand-400">Approved loans</p>
          <p className="mt-1 text-2xl font-semibold text-brand-950 dark:text-white">{money(approved)}</p>
          <p className="mt-2 text-[11px] text-brand-400">{loans.filter((loan) => loan.status === 'approved').length} active</p>
        </div>
        <div className="rounded-2xl border border-brand-100/80 bg-white p-5 dark:border-white/10 dark:bg-[#0f1729]">
          <p className="text-xs font-medium text-brand-500 dark:text-brand-400">Applications</p>
          <p className="mt-1 text-2xl font-semibold text-brand-950 dark:text-white">{loans.length}</p>
          <p className="mt-2 text-[11px] text-brand-400">Lifetime</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel title="Apply for financing" subtitle="Soft check, no impact to your credit score">
          <form onSubmit={submit} className="mt-4 space-y-3">
            <label className="block">
              <span className="text-sm font-semibold text-brand-700 dark:text-slate-200">Loan amount (USD)</span>
              <input
                type="number"
                inputMode="decimal"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value)
                  setError('')
                }}
                placeholder="0.00"
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-brand-700 dark:text-slate-200">Purpose</span>
              <select value={purpose} onChange={(event) => setPurpose(event.target.value)} className={inputClass}>
                {['Business expansion', 'Working capital', 'Equipment', 'Real estate', 'Debt consolidation'].map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-brand-700 dark:text-slate-200">Term</span>
              <select value={term} onChange={(event) => setTerm(event.target.value)} className={inputClass}>
                {['12 months', '24 months', '36 months', '60 months'].map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            {error && <p className="text-xs font-medium text-rose-500">{error}</p>}
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 dark:bg-white dark:text-brand-950 dark:hover:bg-brand-100"
            >
              <Landmark className="size-4" aria-hidden="true" /> Submit application
            </button>
          </form>
        </Panel>

        <Panel title="Your applications" subtitle="Track the status of each request">
          {loans.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-2 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-brand-50 text-brand-400 dark:bg-white/10">
                <Landmark className="size-6" aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold text-brand-600 dark:text-slate-300">No applications yet</p>
              <p className="text-xs text-brand-400">Submit one and it will appear here instantly.</p>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {loans.map((loan) => (
                <LoanRow key={loan.id} loan={loan} />
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}

export function SettingsView() {
  const { displayName, email, saveProfile, theme, toggleTheme, locale, setLocale, locales } = useDashboard()
  const [name, setName] = useState(displayName)
  const [profileEmail, setProfileEmail] = useState(email)
  const [emailAlerts, setEmailAlerts] = useState(true)
  const [smsAlerts, setSmsAlerts] = useState(false)
  const [twoFactor, setTwoFactor] = useState(true)
  const [saved, setSaved] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    saveProfile({ name: name.trim() || displayName, email: profileEmail.trim() || email })
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1800)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <Panel title="Profile" subtitle="How your name appears across Heritage Capital">
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block">
            <span className="text-sm font-semibold text-brand-700 dark:text-slate-200">Full name / business name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-brand-700 dark:text-slate-200">Email</span>
            <input type="email" value={profileEmail} onChange={(event) => setProfileEmail(event.target.value)} className={inputClass} />
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 dark:bg-white dark:text-brand-950 dark:hover:bg-brand-100"
          >
            {saved ? <CheckCircle2 className="size-4 text-emerald-400" aria-hidden="true" /> : <ShieldCheck className="size-4" aria-hidden="true" />}
            {saved ? 'Saved' : 'Save profile'}
          </button>
        </form>
      </Panel>

      <div className="space-y-6">
        <Panel title="Preferences" subtitle="Appearance and language">
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-3 dark:bg-white/5">
              <span className="text-sm font-medium text-brand-700 dark:text-slate-200">Dark mode</span>
              <Toggle on={theme === 'dark'} onClick={toggleTheme} label="Toggle dark mode" />
            </div>
            <label className="block rounded-xl bg-sand-50 px-3.5 py-3 dark:bg-white/5">
              <span className="text-sm font-medium text-brand-700 dark:text-slate-200">Language</span>
              <select value={locale} onChange={(event) => setLocale(event.target.value)} className={inputClass}>
                {locales.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Panel>

        <Panel title="Notifications" subtitle="Choose how we reach you">
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-3 dark:bg-white/5">
              <span className="text-sm font-medium text-brand-700 dark:text-slate-200">Email alerts</span>
              <Toggle on={emailAlerts} onClick={() => setEmailAlerts((value) => !value)} label="Toggle email alerts" />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-3 dark:bg-white/5">
              <span className="text-sm font-medium text-brand-700 dark:text-slate-200">SMS alerts</span>
              <Toggle on={smsAlerts} onClick={() => setSmsAlerts((value) => !value)} label="Toggle SMS alerts" />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-3 dark:bg-white/5">
              <span className="text-sm font-medium text-brand-700 dark:text-slate-200">Two-factor authentication</span>
              <Toggle on={twoFactor} onClick={() => setTwoFactor((value) => !value)} label="Toggle two-factor authentication" />
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}

const faqs = [
  { q: 'How do I reset my password?', a: 'Open Settings, then Security, and choose “Reset password”. We will email a secure link that expires in 15 minutes.' },
  { q: 'When do Zelle transfers arrive?', a: 'Most Zelle transfers arrive within minutes. If your recipient is not enrolled yet, they will receive a claim link by email or SMS.' },
  { q: 'Are my deposits insured?', a: 'Yes. Cash deposits are FDIC insured up to $250,000 per depositor, per ownership category, through our partner bank.' },
  { q: 'How do I add a new card?', a: 'Go to Cards, select “Apply for a card”, and confirm the activation price. The fee is debited from your available balance and the card is issued instantly.' },
]

export function SupportView() {
  const { setChatOpen, openModal } = useDashboard()
  const [open, setOpen] = useState<number | null>(0)

  return (
    <div className="space-y-6">
      <div className="hero-grid relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c1f3a] to-[#050d1c] p-6 text-white sm:p-8">
        <h2 className="text-2xl font-semibold sm:text-3xl">We're here, around the clock.</h2>
        <p className="mt-2 max-w-xl text-sm text-brand-100/75">
          Reach a human in seconds through live chat, or browse answers to the questions we hear most.
        </p>
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-brand-950 transition hover:bg-gold-300"
        >
          <MessageCircle className="size-4" aria-hidden="true" /> Start live chat
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Live chat', desc: 'Average wait under 1 min', icon: MessageCircle, action: () => setChatOpen(true) },
          { label: 'Email us', desc: 'support@heritagecapital.live', icon: Mail, action: () => { window.location.href = 'mailto:support@heritagecapital.live' } },
          { label: 'Call us', desc: '+1 (800) 555-0142', icon: Phone, action: () => { window.location.href = 'tel:+18005550142' } },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="flex items-center gap-3 rounded-2xl border border-brand-100/80 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-300 dark:border-white/10 dark:bg-[#0f1729] dark:hover:border-brand-400/40"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
              <item.icon className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-brand-950 dark:text-white">{item.label}</span>
              <span className="block text-[11px] text-brand-500 dark:text-brand-400">{item.desc}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Frequently asked questions" subtitle="Tap a question to expand">
          <div className="mt-4 divide-y divide-brand-100/70 dark:divide-white/5">
            {faqs.map((faq, index) => {
              const isOpen = open === index
              return (
                <div key={faq.q} className="py-2">
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-3 py-2 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="text-sm font-semibold text-brand-950 dark:text-white">{faq.q}</span>
                    <ChevronDown className={cn('size-4 shrink-0 text-brand-400 transition-transform', isOpen && 'rotate-180')} aria-hidden="true" />
                  </button>
                  {isOpen && <p className="pr-6 pb-2 text-sm leading-6 text-brand-500 dark:text-brand-400">{faq.a}</p>}
                </div>
              )
            })}
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel title="Quick links" subtitle="Common self-service actions">
            <div className="mt-4 space-y-2">
              {[
                { label: 'View bank details', icon: Landmark, modal: 'bank' as const },
                { label: 'Freeze a card', icon: Snowflake, modal: null },
                { label: 'Schedule a payment', icon: ReceiptText, modal: 'paybill' as const },
                { label: 'Transfer money', icon: ArrowLeftRight, modal: 'transfer' as const },
              ].map((link) => (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => (link.modal ? openModal(link.modal) : openModal('bank'))}
                  className="flex w-full items-center gap-3 rounded-xl bg-sand-50 px-3.5 py-2.5 text-left text-sm font-medium text-brand-700 transition hover:bg-brand-50 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                >
                  <link.icon className="size-4 text-brand-600 dark:text-brand-300" aria-hidden="true" />
                  {link.label}
                </button>
              ))}
            </div>
          </Panel>
          <Panel title="Security center" subtitle="Protecting your account">
            <div className="mt-4 flex items-start gap-3 rounded-xl bg-emerald-50 px-3.5 py-3 text-xs leading-5 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Your account is protected with 256-bit encryption, biometric sign-in and 24/7 fraud monitoring.
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-brand-500 dark:text-brand-400">
              <Building2 className="size-4 shrink-0" aria-hidden="true" />
              Heritage Capital, N.A. · Member FDIC
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

export function DashboardView() {
  const { activeView } = useDashboard()

  switch (activeView) {
    case 'transfers':
      return <TransfersView />
    case 'zelle':
      return <ZelleView />
    case 'international':
      return <InternationalView />
    case 'cards':
      return <CardsView />
    case 'crypto':
      return <CryptoView />
    case 'loans':
      return <LoansView />
    case 'settings':
      return <SettingsView />
    case 'support':
      return <SupportView />
    default:
      return <DashboardHome />
  }
}

export function ViewFooter() {
  const { setChatOpen } = useDashboard()
  return (
    <footer className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-brand-100 pt-5 text-[11px] text-brand-400 sm:flex-row dark:border-white/10 dark:text-brand-500">
      <p>© {currentYear} Heritage Capital, N.A. · Member FDIC · Equal Housing Lender</p>
      <button type="button" onClick={() => setChatOpen(true)} className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-800 dark:text-brand-300 dark:hover:text-white">
        <LifeBuoy className="size-3.5" aria-hidden="true" />
        Need help? Chat with us
      </button>
    </footer>
  )
}

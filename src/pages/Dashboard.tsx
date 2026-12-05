import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/authStore'
import { DashboardContext, localeOptions } from '../components/dashboard/context'
import type {
  AddMoneyInput,
  CardRecord,
  ChatMessage,
  CryptoHolding,
  CryptoSendInput,
  CryptoSendResult,
  CryptoSettings,
  CryptoTradeResult,
  LoanApplication,
  LoanInput,
  ModalKind,
  NotificationRecord,
  PayBillInput,
  ProfileInput,
  RequestInput,
  SendInput,
  Theme,
  TradeInput,
  Transaction,
  TransferInput,
  ViewKey,
  ZelleInput,
} from '../components/dashboard/context'
import { Sidebar, TopBar } from '../components/dashboard/Shell'
import { ChatPanel, DashboardModals } from '../components/dashboard/Modals'
import { DashboardView, ViewFooter } from '../components/dashboard/Views'
import {
  defaultCryptoSettings,
  fetchCryptoSettings,
  fetchMemberInvestments,
  fetchMemberStatus,
  fetchMemberTransactions,
  sendMemberCrypto,
  tradeMemberCrypto,
} from '../services/contentApi'
import type { MemberTransaction } from '../services/contentApi'

const makeId = () => Math.random().toString(36).slice(2, 10)

const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

function displayNameFromEmail(email: string) {
  const local = email.split('@')[0]?.trim()
  if (!local) return 'Member'
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

const initialCards: CardRecord[] = [
  {
    id: 'card-1',
    label: 'Heritage Business',
    holder: '',
    number: '4024007194828644',
    expiry: '08/29',
    frozen: false,
    network: 'VISA',
    tint: 'navy',
  },
  {
    id: 'card-2',
    label: 'Operations',
    holder: '',
    number: '5312449820181122',
    expiry: '03/28',
    frozen: false,
    network: 'Mastercard',
    tint: 'gold',
  },
]

const initialNotifications: NotificationRecord[] = [
  { id: 'n1', title: 'Welcome to Heritage Capital', body: 'Your dashboard is ready. Review your accounts and recent activity.', time: 'Just now', read: false },
  { id: 'n2', title: 'Security tip', body: 'Turn on two-factor authentication in Settings to protect your account.', time: '1h ago', read: false },
  { id: 'n3', title: 'Secure sign-in', body: 'Your account is protected with 256-bit encryption and fraud monitoring.', time: 'Yesterday', read: true },
]

const initialLoans: LoanApplication[] = []

const initialChat: ChatMessage[] = [
  { id: 'c1', from: 'agent', text: 'Hi there! Welcome to Heritage Capital. How can I help you today?', time: 'Just now' },
]

function autoReply(message: string) {
  const lower = message.toLowerCase()
  if (lower.includes('zelle')) return 'Zelle transfers usually arrive within minutes. Head to the Zelle tab to send money to a saved contact or add a new one.'
  if (lower.includes('card')) return 'You can freeze, reveal or create a new card under the Cards tab. Want me to open it for you?'
  if (lower.includes('loan')) return 'Our lending team reviews applications within one business day. You can apply directly from the Loans tab.'
  if (lower.includes('transfer') || lower.includes('send') || lower.includes('wire')) {
    return 'I can help with that. Open the Transfers tab and choose Send Money, Transfer or Zelle — I will guide you through the steps.'
  }
  if (lower.includes('balance') || lower.includes('deposit')) {
    return 'Your available balance is shown at the top of the dashboard and updates in real time as activity posts.'
  }
  return 'Thanks for reaching out! A Heritage specialist will follow up shortly. Is there anything else I can help with?'
}

export function Dashboard() {
  const { session } = useAuth()

  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem('hc-dashboard-theme')
    if (stored === 'light' || stored === 'dark') return stored
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  const [locale, setLocaleState] = useState(() => localStorage.getItem('hc-dashboard-locale') ?? 'en-US')
  const [activeView, setActiveView] = useState<ViewKey>('dashboard')
  const [modal, setModal] = useState<ModalKind>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [fiat, setFiat] = useState(0)
  const [holdings, setHoldings] = useState<CryptoHolding[]>([])
  const [cryptoSettings, setCryptoSettings] = useState<CryptoSettings>(defaultCryptoSettings)

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState(session?.email ?? '')
  const [accountNumber, setAccountNumber] = useState('')
  const [routingNumber, setRoutingNumber] = useState('')

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [cards, setCards] = useState<CardRecord[]>(initialCards)
  const [notifications, setNotifications] = useState<NotificationRecord[]>(initialNotifications)
  const [loans, setLoans] = useState<LoanApplication[]>(initialLoans)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(initialChat)

  const resolvedDisplayName = displayName || (session?.email ? displayNameFromEmail(session.email) : 'Member')

  const toastTimer = useRef<number | null>(null)
  const replyTimers = useRef<number[]>([])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('hc-dashboard-theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('hc-dashboard-locale', locale)
  }, [locale])

  useEffect(() => {
    const memberEmail = session?.email?.trim().toLowerCase()
    if (!memberEmail) return

    let active = true
    Promise.all([
      fetchMemberStatus(memberEmail),
      fetchMemberInvestments(memberEmail),
      fetchMemberTransactions(memberEmail),
      fetchCryptoSettings(),
    ]).then(([status, investments, memberTransactions, settings]) => {
      if (!active) return

      const memberName = status.name.trim() || displayNameFromEmail(memberEmail)
      setDisplayName((current) => current || memberName)
      setCards((current) =>
        current.map((card) => (card.holder ? card : { ...card, holder: memberName.toUpperCase() })),
      )
      setEmail((current) => (status.email ? status.email : current))
      setAccountNumber(status.accountNumber ?? '')
      setRoutingNumber(status.routingNumber ?? '')
      setFiat(status.balance)
      setHoldings(
        investments.map((investment) => {
          const units = Number(investment.units) || 0
          const valueUsd = Number(investment.valueUsd) || 0
          const symbol = investment.symbol?.trim().toUpperCase() || '—'
          return {
            id: investment.id,
            symbol,
            name: investment.name?.trim() || symbol,
            units,
            valueUsd,
            priceUsd:
              Number(investment.priceUsd) > 0
                ? Number(investment.priceUsd)
                : units > 0
                  ? valueUsd / units
                  : 0,
            network: investment.network?.trim() ?? '',
            receiveAddress: investment.receiveAddress?.trim() ?? '',
            receiveMemo: investment.receiveMemo?.trim() ?? '',
          }
        }),
      )
      setCryptoSettings(settings)
      setTransactions(
        memberTransactions.map((transaction: MemberTransaction) => ({
          id: transaction.id,
          name: transaction.name,
          category: transaction.category || 'General',
          amount: Number(transaction.amount) || 0,
          type: transaction.type,
          date: transaction.dateTime,
          status:
            transaction.status === 'successful'
              ? 'completed'
              : transaction.status === 'failed'
                ? 'failed'
                : 'pending',
        })),
      )
    })

    return () => {
      active = false
    }
  }, [session?.email])

  useEffect(() => {
    const replyTimersAtMount = replyTimers.current
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      replyTimersAtMount.forEach((timer) => window.clearTimeout(timer))
      document.documentElement.classList.remove('dark')
    }
  }, [])

  const money = useMemo(() => {
    const formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    return (value: number) => formatter.format(value)
  }, [locale])

  const cryptoAmount = (value: number, symbol?: string) => {
    const formatted = value.toLocaleString(locale, { maximumFractionDigits: 6 })
    return symbol ? `${formatted} ${symbol}` : formatted
  }

  const dateLabel = (iso: string) => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(new Date(iso))

  const showToast = (message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3400)
  }

  const addTransaction = (entry: Pick<Transaction, 'name' | 'category' | 'amount' | 'type'> & { status?: Transaction['status'] }) => {
    setTransactions((current) => [
      { id: makeId(), date: new Date().toISOString(), status: entry.status ?? 'completed', ...entry },
      ...current,
    ])
  }

  const pushNotification = (title: string, body: string) => {
    setNotifications((current) => [{ id: makeId(), title, body, time: 'Just now', read: false }, ...current])
  }

  const navigate = (view: ViewKey) => {
    setActiveView(view)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openModal = (kind: ModalKind) => setModal(kind)
  const closeModal = () => setModal(null)
  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  const setLocale = (code: string) => setLocaleState(code)

  const markAllRead = () => setNotifications((current) => current.map((item) => ({ ...item, read: true })))
  const markRead = (id: string) =>
    setNotifications((current) => current.map((item) => (item.id === id ? { ...item, read: true } : item)))

  const sendMoney = ({ recipient, amount, memo }: SendInput) => {
    setFiat((current) => Math.max(0, current - amount))
    addTransaction({ name: recipient, category: 'Transfer', amount, type: 'debit' })
    pushNotification('Payment sent', `${money(amount)} was sent to ${recipient}.${memo ? ` Memo: ${memo}` : ''}`)
    showToast(`${money(amount)} sent to ${recipient}`)
  }

  const addMoney = ({ amount, source }: AddMoneyInput) => {
    setFiat((current) => current + amount)
    addTransaction({ name: source, category: 'Deposit', amount, type: 'credit' })
    pushNotification('Funds added', `${money(amount)} was added from ${source}.`)
    showToast(`${money(amount)} added to your balance`)
  }

  const sendZelle = ({ recipient, amount, memo }: ZelleInput) => {
    setFiat((current) => Math.max(0, current - amount))
    addTransaction({ name: recipient, category: 'Zelle', amount, type: 'debit' })
    pushNotification('Zelle transfer sent', `${money(amount)} was sent to ${recipient}.${memo ? ` Note: ${memo}` : ''}`)
    showToast(`${money(amount)} sent via Zelle`)
  }

  const transfer = ({ to, amount, memo, method }: TransferInput) => {
    setFiat((current) => Math.max(0, current - amount))
    addTransaction({ name: to, category: method === 'Wire' ? 'Wire' : 'Transfer', amount, type: 'debit' })
    pushNotification('Transfer initiated', `${money(amount)} is on its way to ${to} via ${method}.${memo ? ` Memo: ${memo}` : ''}`)
    showToast(`${money(amount)} transfer scheduled`)
  }

  const payBill = ({ payee, amount, category }: PayBillInput) => {
    setFiat((current) => Math.max(0, current - amount))
    addTransaction({ name: payee, category, amount, type: 'debit' })
    pushNotification('Bill scheduled', `${money(amount)} to ${payee} has been scheduled.`)
    showToast(`${money(amount)} bill scheduled for ${payee}`)
  }

  const requestMoney = ({ from, amount, note }: RequestInput) => {
    pushNotification('Payment request sent', `You requested ${money(amount)} from ${from}.${note ? ` Note: ${note}` : ''}`)
    showToast(`Request for ${money(amount)} sent to ${from}`)
  }

  const toggleFreeze = (id: string) => {
    const card = cards.find((item) => item.id === id)
    if (!card) return
    setCards((current) => current.map((item) => (item.id === id ? { ...item, frozen: !item.frozen } : item)))
    showToast(`${card.label} ${card.frozen ? 'unfrozen' : 'frozen'}`)
  }

  const addCard = () => {
    const number = `4${Array.from({ length: 15 }, () => Math.floor(Math.random() * 10)).join('')}`
    const now = new Date()
    const expiry = `${String(now.getMonth() + 1).padStart(2, '0')}/${String((now.getFullYear() + 4) % 100).padStart(2, '0')}`
    const card: CardRecord = {
      id: makeId(),
      label: `Virtual card ${cards.length + 1}`,
      holder: resolvedDisplayName.toUpperCase(),
      number,
      expiry,
      frozen: false,
      network: 'VISA',
      tint: cards.length % 2 === 0 ? 'navy' : 'gold',
    }
    setCards((current) => [...current, card])
    pushNotification('New card issued', `${card.label} is ready to use immediately.`)
    showToast(`${card.label} created`)
  }

  const tradeCrypto = async ({
    investmentId,
    side,
    amount,
    fundingSource,
    cardLast4,
    cardBrand,
  }: TradeInput): Promise<CryptoTradeResult> => {
    const holding = holdings.find((item) => item.id === investmentId)
    if (!holding) return { ok: false, error: 'That asset is not in your wallet yet.' }
    if (!Number.isFinite(holding.priceUsd) || holding.priceUsd <= 0) {
      return { ok: false, error: 'A current price for this asset is not available.' }
    }
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: 'Enter an amount greater than zero.' }
    if (side === 'buy' && !cryptoSettings.buyEnabled) {
      return { ok: false, error: 'Crypto purchases are currently paused.' }
    }
    if (side === 'sell' && !cryptoSettings.sellEnabled) {
      return { ok: false, error: 'Crypto sales are currently paused.' }
    }
    if (amount < cryptoSettings.minTradeUsd) {
      return { ok: false, error: `The minimum crypto trade is ${money(cryptoSettings.minTradeUsd)}.` }
    }
    if (cryptoSettings.maxTradeUsd > 0 && amount > cryptoSettings.maxTradeUsd) {
      return { ok: false, error: `The maximum crypto trade is ${money(cryptoSettings.maxTradeUsd)}.` }
    }
    if (side === 'buy' && fundingSource === 'balance' && !cryptoSettings.allowBalanceFunding) {
      return { ok: false, error: 'Account balance funding is currently unavailable.' }
    }
    if (side === 'buy' && fundingSource === 'card' && !cryptoSettings.allowCardFunding) {
      return { ok: false, error: 'Card funding is currently unavailable.' }
    }
    if (side === 'buy' && fundingSource === 'card' && !/^\d{4}$/.test(cardLast4 ?? '')) {
      return { ok: false, error: 'Select a card to fund this purchase.' }
    }
    if (side === 'sell' && amount > holding.valueUsd + 0.005) {
      return { ok: false, error: `You only hold ${money(holding.valueUsd)} in ${holding.symbol}.` }
    }

    const cardFee =
      side === 'buy' && fundingSource === 'card'
        ? Math.round(((amount * cryptoSettings.cardFeePercent) / 100) * 100) / 100
        : 0
    const total = Math.round((amount + cardFee) * 100) / 100
    if (side === 'buy' && fundingSource === 'balance' && total > fiat + 0.005) {
      return { ok: false, error: 'Insufficient cash balance.' }
    }

    const result = await tradeMemberCrypto({
      email: (session?.email ?? email).trim().toLowerCase(),
      investmentId,
      side,
      amountUsd: amount,
      fundingSource,
      cardLast4,
      cardBrand,
    })

    if (result.error && result.error.status !== 0) {
      return { ok: false, error: result.error.message }
    }

    const serverHolding = result.data?.investment
    const nextHolding: CryptoHolding = serverHolding
      ? {
          ...holding,
          units: Number(serverHolding.units) || 0,
          valueUsd: Number(serverHolding.valueUsd) || 0,
          priceUsd:
            Number(serverHolding.priceUsd) > 0
              ? Number(serverHolding.priceUsd)
              : Number(serverHolding.units) > 0
                ? Number(serverHolding.valueUsd) / Number(serverHolding.units)
                : holding.priceUsd,
          network: serverHolding.network ?? holding.network,
          receiveAddress: serverHolding.receiveAddress ?? holding.receiveAddress,
          receiveMemo: serverHolding.receiveMemo ?? holding.receiveMemo,
        }
      : side === 'buy'
        ? {
            ...holding,
            units: Math.round((holding.units + amount / holding.priceUsd) * 1e8) / 1e8,
            valueUsd: Math.round((holding.valueUsd + amount) * 100) / 100,
          }
        : {
            ...holding,
            units: Math.max(
              0,
              Math.round((holding.units - (amount / holding.valueUsd) * holding.units) * 1e8) / 1e8,
            ),
            valueUsd: Math.max(0, Math.round((holding.valueUsd - amount) * 100) / 100),
          }

    setHoldings((current) => current.map((item) => (item.id === holding.id ? nextHolding : item)))
    if (side === 'sell') {
      setFiat((current) => current + amount)
    } else if (fundingSource === 'balance') {
      setFiat((current) => current - amount)
    }

    const serverTransaction = result.data?.transaction
    addTransaction(
      serverTransaction
        ? {
            name: serverTransaction.name,
            category: serverTransaction.category || 'Crypto',
            amount: Number(serverTransaction.amount) || 0,
            type: serverTransaction.type,
          }
        : {
            name:
              side === 'buy' && fundingSource === 'card'
                ? `Buy ${holding.symbol} (card •••• ${cardLast4})`
                : `${side === 'buy' ? 'Buy' : 'Sell'} ${holding.symbol}`,
            category: 'Crypto',
            amount: side === 'buy' && fundingSource === 'card' ? total : amount,
            type: side === 'buy' ? 'debit' : 'credit',
          },
    )

    pushNotification(
      side === 'buy' ? 'Crypto purchase' : 'Crypto sale',
      side === 'buy'
        ? `You bought ${money(amount)} of ${holding.symbol}${fundingSource === 'card' ? ` with a card ending ${cardLast4}` : ''}.`
        : `You sold ${money(amount)} of ${holding.symbol} to your account balance.`,
    )
    showToast(
      side === 'buy'
        ? `Bought ${holding.symbol} for ${money(amount)}`
        : `Sold ${holding.symbol} for ${money(amount)}`,
    )
    return { ok: true, fee: cardFee, total, investment: nextHolding }
  }

  const sendCrypto = async ({
    investmentId,
    symbol,
    address,
    amountUnits,
    memo,
  }: CryptoSendInput): Promise<CryptoSendResult> => {
    const holding = holdings.find((item) => item.id === investmentId)
    if (!holding) return { ok: false, error: 'That crypto asset is not in your wallet.' }
    if (!cryptoSettings.sendEnabled) return { ok: false, error: 'Crypto sends are currently paused.' }
    if (!/^[A-Za-z0-9:_-]{12,128}$/.test(address.trim())) {
      return { ok: false, error: 'Enter a valid destination wallet address.' }
    }
    if (!Number.isFinite(amountUnits) || amountUnits <= 0) {
      return { ok: false, error: 'Enter an amount greater than zero.' }
    }
    if (amountUnits > holding.units) {
      return { ok: false, error: 'Amount exceeds your available balance.' }
    }

    const priceUsd = holding.units > 0 ? holding.valueUsd / holding.units : 0
    const valueUsd = Math.round(priceUsd * amountUnits * 100) / 100
    if (cryptoSettings.minSendUsd > 0 && valueUsd < cryptoSettings.minSendUsd) {
      return {
        ok: false,
        error: `The minimum crypto send is ${money(cryptoSettings.minSendUsd)}.`,
      }
    }

    const result = await sendMemberCrypto({
      email: (session?.email ?? email).trim().toLowerCase(),
      investmentId,
      address: address.trim(),
      amountUnits,
      memo: memo.trim(),
    })

    if (result.error && result.error.status !== 0) {
      return { ok: false, error: result.error.message }
    }

    if (result.data?.investment) {
      const updated = result.data.investment
      const nextUnits = Number(updated.units) || 0
      const nextValue = Number(updated.valueUsd) || 0
      setHoldings((current) =>
        current.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                units: nextUnits,
                valueUsd: nextValue,
                priceUsd:
                  Number(updated.priceUsd) > 0
                    ? Number(updated.priceUsd)
                    : nextUnits > 0
                      ? nextValue / nextUnits
                      : item.priceUsd,
              }
            : item,
        ),
      )
    } else {
      const nextUnits = Math.max(0, Math.round((holding.units - amountUnits) * 1e8) / 1e8)
      setHoldings((current) =>
        current.map((item) =>
          item.id === holding.id
            ? {
                ...item,
                units: nextUnits,
                valueUsd: nextUnits === 0 ? 0 : Math.max(0, Math.round((item.valueUsd - valueUsd) * 100) / 100),
              }
            : item,
        ),
      )
    }

    const transfer = result.data?.transfer ?? {
      symbol: holding.symbol,
      units: amountUnits,
      valueUsd,
      address: address.trim(),
      network: holding.network,
      memo: memo.trim(),
    }
    addTransaction({ name: `Send ${symbol}`, category: 'Crypto', amount: valueUsd, type: 'debit' })
    pushNotification(
      'Crypto sent',
      `${cryptoAmount(amountUnits, symbol)} (${money(valueUsd)}) was sent to ${address.trim()}.`,
    )
    showToast(`${cryptoAmount(amountUnits, symbol)} sent`)

    return { ok: true, transfer }
  }

  const applyLoan = ({ amount, purpose, term }: LoanInput) => {
    setLoans((current) => [
      { id: makeId(), amount, purpose, term, status: 'pending', createdAt: new Date().toISOString() },
      ...current,
    ])
    pushNotification('Loan application received', `Your ${money(amount)} request for ${purpose} is under review.`)
    showToast('Loan application submitted')
  }

  const saveProfile = ({ name, email: nextEmail }: ProfileInput) => {
    setDisplayName(name)
    setEmail(nextEmail)
    setCards((current) => current.map((card) => ({ ...card, holder: name.toUpperCase() })))
    showToast('Profile updated')
  }

  const sendChat = (message: string) => {
    setChatMessages((current) => [...current, { id: makeId(), from: 'user', text: message, time: clock() }])
    const reply = autoReply(message)
    const timer = window.setTimeout(() => {
      setChatMessages((current) => [...current, { id: makeId(), from: 'agent', text: reply, time: clock() }])
    }, 1000)
    replyTimers.current.push(timer)
  }

  const initials = resolvedDisplayName
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const unread = notifications.filter((item) => !item.read).length
  const cryptoTotal = holdings.reduce((sum, holding) => sum + holding.valueUsd, 0)

  return (
    <DashboardContext.Provider
      value={{
        displayName: resolvedDisplayName,
        email,
        initials,
        accountMasked: accountNumber ? `•••• ${accountNumber.slice(-4)}` : '•••• ————',
        accountNumber,
        routingNumber,
        fiat,
        holdings,
        cryptoTotal,
        cryptoSettings,
        transactions,
        cards,
        notifications,
        loans,
        theme,
        locale,
        locales: localeOptions,
        activeView,
        unread,
        modal,
        toast,
        money,
        cryptoAmount,
        dateLabel,
        navigate,
        openModal,
        closeModal,
        toggleTheme,
        setLocale,
        markAllRead,
        markRead,
        sendMoney,
        addMoney,
        sendZelle,
        transfer,
        payBill,
        requestMoney,
        toggleFreeze,
        addCard,
        tradeCrypto,
        sendCrypto,
        applyLoan,
        saveProfile,
        chatOpen,
        setChatOpen,
        chatMessages,
        sendChat,
      }}
    >
      <div className="min-h-screen bg-sand-50 text-brand-950 transition-colors dark:bg-[#070e1a] dark:text-brand-50">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="lg:pl-[278px]">
          <TopBar onOpenMenu={() => setSidebarOpen(true)} />
          <main className="mx-auto w-full max-w-[1500px] px-4 py-7 pb-24 sm:px-6 lg:px-8">
            <div key={activeView} className="animate-rise">
              <DashboardView />
            </div>
            <ViewFooter />
          </main>
        </div>

        <DashboardModals />
        <ChatPanel />

        {toast && (
          <div className="fixed bottom-6 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-full bg-brand-950 px-4 py-2.5 text-sm font-semibold text-white shadow-2xl animate-rise dark:bg-white dark:text-brand-950">
            <CheckCircle2 className="size-4 text-gold-300 dark:text-gold-600" aria-hidden="true" />
            {toast}
          </div>
        )}
      </div>
    </DashboardContext.Provider>
  )
}

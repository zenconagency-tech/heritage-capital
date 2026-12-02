import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/authStore'
import { DashboardContext, localeOptions } from '../components/dashboard/context'
import type {
  AddMoneyInput,
  CardRecord,
  ChatMessage,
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

const makeId = () => Math.random().toString(36).slice(2, 10)

const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

function isoDaysAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

const initialTransactions: Transaction[] = [
  { id: 't1', name: 'Stripe payout', category: 'Deposit', amount: 18450, type: 'credit', date: isoDaysAgo(0), status: 'completed' },
  { id: 't2', name: 'AWS', category: 'Software', amount: 1240, type: 'debit', date: isoDaysAgo(1), status: 'completed' },
  { id: 't3', name: 'Amara Cole', category: 'Zelle', amount: 850, type: 'credit', date: isoDaysAgo(2), status: 'completed' },
  { id: 't4', name: 'Payroll run', category: 'Payroll', amount: 9600, type: 'debit', date: isoDaysAgo(3), status: 'pending' },
  { id: 't5', name: 'Northwind Supply', category: 'Vendor', amount: 5120, type: 'debit', date: isoDaysAgo(4), status: 'completed' },
  { id: 't6', name: 'Treasury interest', category: 'Interest', amount: 328.4, type: 'credit', date: isoDaysAgo(5), status: 'completed' },
  { id: 't7', name: 'Devon Park', category: 'Zelle', amount: 240, type: 'debit', date: isoDaysAgo(6), status: 'completed' },
  { id: 't8', name: 'Office lease', category: 'Rent', amount: 7800, type: 'debit', date: isoDaysAgo(8), status: 'completed' },
  { id: 't9', name: 'Paid social', category: 'Marketing', amount: 2150, type: 'debit', date: isoDaysAgo(10), status: 'completed' },
  { id: 't10', name: 'Client retainer', category: 'Deposit', amount: 12000, type: 'credit', date: isoDaysAgo(12), status: 'completed' },
]

const initialCards: CardRecord[] = [
  {
    id: 'card-1',
    label: 'Remedy Business',
    holder: 'REMEDY TECHNOLOGIES',
    number: '4024007194828644',
    expiry: '08/29',
    frozen: false,
    network: 'VISA',
    tint: 'navy',
  },
  {
    id: 'card-2',
    label: 'Operations',
    holder: 'REMEDY TECHNOLOGIES',
    number: '5312449820181122',
    expiry: '03/28',
    frozen: false,
    network: 'Mastercard',
    tint: 'gold',
  },
]

const initialNotifications: NotificationRecord[] = [
  { id: 'n1', title: 'Deposit received', body: 'A $18,450.00 Stripe payout posted to your account.', time: '2m ago', read: false },
  { id: 'n2', title: 'Card used', body: 'Your virtual card was used at AWS for $1,240.00.', time: '1h ago', read: false },
  { id: 'n3', title: 'Zelle payment', body: 'Amara Cole sent you $850.00.', time: 'Yesterday', read: true },
  { id: 'n4', title: 'Security check', body: 'New sign-in from San Francisco, CA.', time: '2 days ago', read: true },
]

const initialLoans: LoanApplication[] = [
  { id: 'l1', amount: 45000, purpose: 'Working capital', term: '24 months', status: 'approved', createdAt: isoDaysAgo(120) },
]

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

  const [fiat, setFiat] = useState(266583)
  const [btc, setBtc] = useState(0.220385)
  const [eth, setEth] = useState(1.842)
  const [btcPrice] = useState(68420.5)
  const [ethPrice] = useState(3520.4)

  const [displayName, setDisplayName] = useState('Remedy Technologies')
  const [email, setEmail] = useState(session?.email ?? 'treasury@remedytech.io')
  const accountNumber = '777316248644'
  const routingNumber = '021000057'

  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions)
  const [cards, setCards] = useState<CardRecord[]>(initialCards)
  const [notifications, setNotifications] = useState<NotificationRecord[]>(initialNotifications)
  const [loans, setLoans] = useState<LoanApplication[]>(initialLoans)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(initialChat)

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
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      replyTimers.current.forEach((timer) => window.clearTimeout(timer))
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

  const btcAmount = (value: number) => `${value.toFixed(6)} BTC`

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
      holder: displayName.toUpperCase(),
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

  const tradeCrypto = ({ asset, side, amount }: TradeInput) => {
    const price = asset === 'BTC' ? btcPrice : ethPrice
    const held = asset === 'BTC' ? btc : eth
    if (side === 'buy') {
      if (amount > fiat) return { ok: false, error: 'Insufficient cash balance' }
      setFiat((current) => current - amount)
      if (asset === 'BTC') setBtc((current) => current + amount / price)
      else setEth((current) => current + amount / price)
      addTransaction({ name: `Buy ${asset}`, category: 'Crypto', amount, type: 'debit' })
      pushNotification('Crypto purchase', `You bought ${asset} for ${money(amount)}.`)
      showToast(`Bought ${asset} for ${money(amount)}`)
      return { ok: true }
    }
    const value = held * price
    if (amount > value) return { ok: false, error: `You only hold ${money(value)} in ${asset}` }
    const units = amount / price
    if (asset === 'BTC') setBtc((current) => Math.max(0, current - units))
    else setEth((current) => Math.max(0, current - units))
    setFiat((current) => current + amount)
    addTransaction({ name: `Sell ${asset}`, category: 'Crypto', amount, type: 'credit' })
    pushNotification('Crypto sale', `You sold ${asset} for ${money(amount)}.`)
    showToast(`Sold ${asset} for ${money(amount)}`)
    return { ok: true }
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

  const initials = displayName
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const unread = notifications.filter((item) => !item.read).length

  return (
    <DashboardContext.Provider
      value={{
        displayName,
        email,
        initials,
        accountMasked: `•••• ${accountNumber.slice(-4)}`,
        accountNumber,
        routingNumber,
        fiat,
        btc,
        eth,
        btcPrice,
        ethPrice,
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
        btcAmount,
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
        applyLoan,
        saveProfile,
        chatOpen,
        setChatOpen,
        chatMessages,
        sendChat,
      }}
    >
      <div className="min-h-screen bg-sand-50 text-slate-900 transition-colors dark:bg-[#070e1a] dark:text-slate-100">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="lg:pl-[278px]">
          <TopBar onOpenMenu={() => setSidebarOpen(true)} />
          <main className="mx-auto w-full max-w-[1500px] px-4 py-6 pb-24 sm:px-6 lg:px-8">
            <div key={activeView} className="animate-rise">
              <DashboardView />
            </div>
            <ViewFooter />
          </main>
        </div>

        <DashboardModals />
        <ChatPanel />

        {toast && (
          <div className="fixed bottom-6 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-2xl animate-rise dark:bg-white dark:text-slate-900">
            <CheckCircle2 className="size-4 text-emerald-400 dark:text-emerald-600" aria-hidden="true" />
            {toast}
          </div>
        )}
      </div>
    </DashboardContext.Provider>
  )
}

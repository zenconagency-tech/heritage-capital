import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight,
  Bell,
  Check,
  ChevronDown,
  Coins,
  CreditCard,
  Globe,
  Globe2,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react'
import { Logo } from '../Logo'
import { useAuth } from '../../context/authStore'
import { useDashboard } from './context'
import type { ViewKey } from './context'
import { ZelleMark } from './ui'
import { cn, useClickOutside } from './utils'

const itemBase =
  'relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors'
const activeItem = 'bg-white/10 text-white shadow-[0_10px_30px_-16px_rgba(0,0,0,0.9)]'
const idleItem = 'text-brand-100/70 hover:bg-white/5 hover:text-white'

function ActiveBar({ show }: { show: boolean }) {
  if (!show) return null
  return <span className="absolute left-0 h-5 w-1 rounded-full bg-gold-400" aria-hidden="true" />
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { activeView, navigate, setChatOpen, displayName, email, initials } = useDashboard()
  const [transfersOpen, setTransfersOpen] = useState(true)
  const [lastActiveView, setLastActiveView] = useState(activeView)
  const transfersActive = activeView === 'transfers' || activeView === 'zelle' || activeView === 'international'

  if (activeView !== lastActiveView) {
    setLastActiveView(activeView)
    if (transfersActive) setTransfersOpen(true)
  }

  const go = (view: ViewKey) => {
    navigate(view)
    onClose()
  }

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-brand-950/60 backdrop-blur-sm transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[278px] flex-col overflow-hidden border-r border-white/10 bg-brand-950 text-brand-100 transition-transform duration-300',
          open ? 'translate-x-0' : '-translate-x-full',
          'lg:translate-x-0',
        )}
      >
        <div
          className="pointer-events-none absolute -top-28 -left-24 size-72 rounded-full bg-gold-400/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex h-[78px] items-center justify-between px-5">
          <Logo light compact onClick={onClose} />
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-lg text-brand-100/60 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="no-scrollbar relative flex-1 overflow-y-auto px-3 py-4" aria-label="Dashboard navigation">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-100/40">
            Main menu
          </p>

          <button type="button" onClick={() => go('dashboard')} className={cn(itemBase, activeView === 'dashboard' ? activeItem : idleItem)}>
            <ActiveBar show={activeView === 'dashboard'} />
            <LayoutDashboard className="size-5 shrink-0" aria-hidden="true" />
            Dashboard
          </button>

          <div className="mt-1">
            <div className={cn(itemBase, transfersActive ? activeItem : idleItem, 'pr-1')}>
              <ActiveBar show={transfersActive} />
              <button
                type="button"
                onClick={() => go('transfers')}
                className="flex flex-1 items-center gap-3 text-left"
              >
                <ArrowLeftRight className="size-5 shrink-0" aria-hidden="true" />
                Transfers
              </button>
              <button
                type="button"
                onClick={() => setTransfersOpen((value) => !value)}
                aria-label={transfersOpen ? 'Collapse transfers menu' : 'Expand transfers menu'}
                aria-expanded={transfersOpen}
                className="grid size-7 place-items-center rounded-lg hover:bg-white/10"
              >
                <ChevronDown
                  className={cn('size-4 transition-transform', transfersOpen ? '' : '-rotate-90')}
                  aria-hidden="true"
                />
              </button>
            </div>

            {transfersOpen && (
              <div className="mt-1 ml-4 grid gap-1 border-l border-white/10 pl-3">
                <button
                  type="button"
                  onClick={() => go('zelle')}
                  className={cn(itemBase, 'py-2', activeView === 'zelle' ? activeItem : idleItem)}
                >
                  <ActiveBar show={activeView === 'zelle'} />
                  <ZelleMark className="size-5 text-[11px]" />
                  Zelle Transfer
                </button>
                <button
                  type="button"
                  onClick={() => go('international')}
                  className={cn(itemBase, 'py-2', activeView === 'international' ? activeItem : idleItem)}
                >
                  <ActiveBar show={activeView === 'international'} />
                  <Globe2 className="size-5 shrink-0" aria-hidden="true" />
                  International
                </button>
              </div>
            )}
          </div>

          <button type="button" onClick={() => go('cards')} className={cn(itemBase, 'mt-1', activeView === 'cards' ? activeItem : idleItem)}>
            <ActiveBar show={activeView === 'cards'} />
            <CreditCard className="size-5 shrink-0" aria-hidden="true" />
            Cards
          </button>
          <button type="button" onClick={() => go('crypto')} className={cn(itemBase, 'mt-1', activeView === 'crypto' ? activeItem : idleItem)}>
            <ActiveBar show={activeView === 'crypto'} />
            <Coins className="size-5 shrink-0" aria-hidden="true" />
            Crypto wallet
          </button>
          <button type="button" onClick={() => go('loans')} className={cn(itemBase, 'mt-1', activeView === 'loans' ? activeItem : idleItem)}>
            <ActiveBar show={activeView === 'loans'} />
            <Landmark className="size-5 shrink-0" aria-hidden="true" />
            Loans
          </button>
        </nav>

        <div className="relative border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => go('settings')}
            className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-white/5"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-gold-300/30 bg-gradient-to-br from-gold-300 to-gold-500 text-sm font-bold text-brand-950">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-white">{displayName}</span>
              <span className="block truncate text-xs text-brand-100/50">{email}</span>
            </span>
          </button>

          <div className="mt-2 grid gap-1">
            <button type="button" onClick={() => go('settings')} className={cn(itemBase, 'py-2', activeView === 'settings' ? activeItem : idleItem)}>
              <Settings className="size-4.5 shrink-0" aria-hidden="true" />
              Settings
            </button>
            <button type="button" onClick={() => go('support')} className={cn(itemBase, 'py-2', activeView === 'support' ? activeItem : idleItem)}>
              <LifeBuoy className="size-4.5 shrink-0" aria-hidden="true" />
              Support
            </button>
            <button
              type="button"
              onClick={() => {
                setChatOpen(true)
                onClose()
              }}
              className="mt-1 flex w-full items-center gap-3 rounded-xl bg-gold-400 px-3 py-2.5 text-sm font-semibold text-brand-950 transition hover:bg-gold-300"
            >
              <span className="relative grid size-5 place-items-center">
                <MessageCircle className="size-4.5" aria-hidden="true" />
                <span className="absolute -top-1 -right-1 size-2 rounded-full bg-emerald-400 ring-2 ring-brand-950" />
              </span>
              Live Chat
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}

const viewTitles: Record<ViewKey, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Your money at a glance' },
  transfers: { title: 'Transfers', subtitle: 'Move money securely' },
  zelle: { title: 'Zelle Transfer', subtitle: 'Send money in minutes' },
  international: { title: 'International', subtitle: 'Global payments and FX' },
  cards: { title: 'Cards', subtitle: 'Manage your physical and virtual cards' },
  crypto: { title: 'Crypto', subtitle: 'Your digital asset holdings' },
  loans: { title: 'Loans', subtitle: 'Financing for what comes next' },
  settings: { title: 'Settings', subtitle: 'Profile, security and preferences' },
  support: { title: 'Support', subtitle: 'We are here to help' },
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const {
    activeView,
    displayName,
    initials,
    email,
    theme,
    toggleTheme,
    locale,
    setLocale,
    locales,
    notifications,
    unread,
    markAllRead,
    markRead,
    navigate,
  } = useDashboard()
  const { signOut } = useAuth()
  const routerNavigate = useNavigate()

  const [langOpen, setLangOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)

  const closeLang = useCallback(() => setLangOpen(false), [])
  const closeNotif = useCallback(() => setNotifOpen(false), [])
  const closeAvatar = useCallback(() => setAvatarOpen(false), [])
  const langRef = useClickOutside<HTMLDivElement>(closeLang)
  const notifRef = useClickOutside<HTMLDivElement>(closeNotif)
  const avatarRef = useClickOutside<HTMLDivElement>(closeAvatar)

  const meta = viewTitles[activeView]
  const activeLocale = locales.find((option) => option.code === locale) ?? locales[0]
  const firstName = displayName.split(' ')[0]

  return (
    <header className="sticky top-0 z-30 border-b border-brand-100/80 bg-sand-50/85 backdrop-blur-xl dark:border-white/10 dark:bg-[#070e1a]/85">
      <div className="mx-auto flex h-[78px] max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-brand-100 bg-white/60 text-brand-700 hover:bg-white lg:hidden dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
            aria-label="Open navigation"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-2xl font-semibold tracking-tight text-brand-950 dark:text-white">{meta.title}</h1>
            <p className="hidden truncate text-xs text-brand-500 sm:block dark:text-slate-400">
              {greeting()}, {firstName} · {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen((value) => !value)}
              className="flex items-center gap-1.5 rounded-xl border border-brand-100 bg-white/60 px-2.5 py-2 text-xs font-semibold text-brand-700 transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              aria-haspopup="menu"
              aria-expanded={langOpen}
            >
              <Globe className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{activeLocale.short}</span>
            </button>
            {langOpen && (
              <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-brand-100 bg-white p-1 shadow-xl animate-pop dark:border-white/10 dark:bg-[#111c30]" role="menu">
                {locales.map((option) => (
                  <button
                    key={option.code}
                    type="button"
                    onClick={() => {
                      setLocale(option.code)
                      setLangOpen(false)
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-brand-700 hover:bg-brand-50 dark:text-slate-200 dark:hover:bg-white/10"
                    role="menuitem"
                  >
                    <span>{option.label}</span>
                    {option.code === locale && <Check className="size-4 text-emerald-500" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((value) => !value)}
              className="relative grid size-10 place-items-center rounded-xl border border-brand-100 bg-white/60 text-brand-700 transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
              aria-haspopup="menu"
              aria-expanded={notifOpen}
            >
              <Bell className="size-5" aria-hidden="true" />
              {unread > 0 && (
                <span className="absolute top-1.5 right-1.5 grid min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-4 text-white">
                  {unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-[330px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-xl animate-pop dark:border-white/10 dark:bg-[#111c30]" role="menu">
                <div className="flex items-center justify-between border-b border-brand-100 px-4 py-3 dark:border-white/10">
                  <p className="text-sm font-semibold text-brand-950 dark:text-white">Notifications</p>
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-xs font-semibold text-brand-600 hover:text-brand-800 dark:text-brand-300 dark:hover:text-white"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-brand-500 dark:text-slate-400">You're all caught up.</p>
                  ) : (
                    notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => markRead(item.id)}
                        className="flex w-full gap-3 border-b border-brand-50 px-4 py-3 text-left transition last:border-0 hover:bg-brand-50/60 dark:border-white/5 dark:hover:bg-white/5"
                        role="menuitem"
                      >
                        <span
                          className={cn(
                            'mt-1.5 size-2 shrink-0 rounded-full',
                            item.read ? 'bg-brand-200 dark:bg-white/20' : 'bg-gold-400',
                          )}
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-brand-950 dark:text-white">{item.title}</span>
                          <span className="mt-0.5 block text-xs leading-5 text-brand-500 dark:text-slate-400">{item.body}</span>
                          <span className="mt-1 block text-[11px] text-brand-400 dark:text-slate-500">{item.time}</span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="grid size-10 place-items-center rounded-xl border border-brand-100 bg-white/60 text-brand-700 transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
          </button>

          <div className="relative" ref={avatarRef}>
            <button
              type="button"
              onClick={() => setAvatarOpen((value) => !value)}
              className="flex items-center gap-2 rounded-xl border border-brand-100 bg-white/60 py-1.5 pr-2 pl-1.5 transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
              aria-haspopup="menu"
              aria-expanded={avatarOpen}
            >
              <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-gold-300 to-gold-500 text-xs font-bold text-brand-950">
                {initials}
              </span>
              <ChevronDown className="size-4 text-brand-400" aria-hidden="true" />
            </button>
            {avatarOpen && (
              <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-xl animate-pop dark:border-white/10 dark:bg-[#111c30]" role="menu">
                <div className="border-b border-brand-100 px-4 py-3 dark:border-white/10">
                  <p className="truncate text-sm font-semibold text-brand-950 dark:text-white">{displayName}</p>
                  <p className="truncate text-xs text-brand-500 dark:text-slate-400">{email}</p>
                </div>
                <div className="p-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigate('settings')
                      setAvatarOpen(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-brand-700 hover:bg-brand-50 dark:text-slate-200 dark:hover:bg-white/10"
                    role="menuitem"
                  >
                    <User className="size-4" aria-hidden="true" />
                    Profile & settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('support')
                      setAvatarOpen(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-brand-700 hover:bg-brand-50 dark:text-slate-200 dark:hover:bg-white/10"
                    role="menuitem"
                  >
                    <LifeBuoy className="size-4" aria-hidden="true" />
                    Support center
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      signOut()
                      routerNavigate('/login')
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    role="menuitem"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

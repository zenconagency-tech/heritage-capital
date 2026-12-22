import { useState } from 'react'
import { Menu, Phone, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/authStore'
import { useContent } from '../context/contentStore'
import { navigation } from '../data/site'
import { Button } from './Button'
import { CurrencySwitcher } from './CurrencySwitcher'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Logo } from './Logo'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-brand-50 text-brand-800' : 'text-brand-700 hover:bg-brand-50 hover:text-brand-950'
  }`

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { t } = useTranslation()
  const { session, signOut } = useAuth()
  const { contactInfo } = useContent()
  const closeMenu = () => setMenuOpen(false)
  const handleSignOut = () => {
    signOut()
    closeMenu()
  }

  return (
    <header className="sticky top-0 z-50">
      <div className="border-b border-white/10 bg-brand-950/90 text-brand-100 backdrop-blur-xl">
        <div className="container-page flex min-h-9 items-center justify-between gap-3 py-1.5 text-[11px] sm:text-xs">
          <span className="hidden md:inline">{t('header.tagline')}</span>
          <div className="flex min-w-0 flex-1 items-center justify-between gap-2 sm:justify-end sm:gap-3">
            <div className="flex shrink-0 items-center gap-2">
              <LanguageSwitcher />
              <CurrencySwitcher />
            </div>
            <a className="flex min-w-0 items-center gap-1.5 transition-colors hover:text-white sm:gap-2" href={contactInfo.phoneHref}>
              <Phone className="size-3.5 shrink-0 text-gold-300" aria-hidden="true" />
              <span className="truncate">{t('header.support')} <span className="hidden sm:inline">{contactInfo.phone}</span></span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-b border-white/60 bg-white/70 shadow-[0_18px_60px_-42px_rgba(10,27,40,0.55)] backdrop-blur-2xl backdrop-saturate-150">
        <div className="container-page flex h-[72px] items-center justify-between gap-6">
          <Logo onClick={closeMenu} />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={navClass}
                end={item.to === '/'}
                onClick={closeMenu}
              >
                {t(`nav.${item.key}`)}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {session ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={closeMenu}
                  className="rounded-full px-4 py-2.5 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50"
                >
                  {t('actions.dashboard')}
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-full px-4 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
                >
                  {t('actions.signOut')}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="rounded-full px-4 py-2.5 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50"
                >
                  {t('actions.signIn')}
                </Link>
                <Button to="/register" size="sm" onClick={closeMenu}>
                  {t('actions.openAccount')}
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            className="grid size-11 place-items-center rounded-xl border border-brand-200 text-brand-900 lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>

        {menuOpen && (
          <nav
            id="mobile-navigation"
            className="border-t border-white/60 bg-white/90 backdrop-blur-2xl backdrop-saturate-150 lg:hidden"
            aria-label="Mobile navigation"
          >
            <div className="container-page grid gap-1 py-4">
              {navigation.map((item) => (
                <NavLink key={item.to} to={item.to} className={navClass} onClick={closeMenu}>
                  {t(`nav.${item.key}`)}
                </NavLink>
              ))}
              {session ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={closeMenu}
                    className="rounded-full px-4 py-2.5 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50"
                  >
                    {t('actions.dashboard')}
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="mt-1 rounded-full px-4 py-2.5 text-left text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
                  >
                    {t('actions.signOut')}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className="rounded-full px-4 py-2.5 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50"
                  >
                    {t('actions.signIn')}
                  </Link>
                  <Button to="/register" className="mt-3 w-full" onClick={closeMenu}>
                    {t('actions.openAccount')}
                  </Button>
                </>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  )
}

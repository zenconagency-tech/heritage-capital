import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useContent } from '../context/contentStore'
import { legalLinks, navigation } from '../data/site'
import { Logo } from './Logo'

const currentYear = new Date().getFullYear()

export function Footer() {
  const { t } = useTranslation()
  const { contactInfo } = useContent()

  return (
    <footer className="bg-brand-950 text-brand-100">
      <div className="container-page py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Logo light />
            <p className="mt-6 max-w-sm text-sm leading-7 text-brand-200">
              {t('home.heroDesc')}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="rounded-full border border-brand-800 px-3 py-1 text-xs text-brand-200">
                Member-focused
              </span>
              <span className="rounded-full border border-brand-800 px-3 py-1 text-xs text-brand-200">
                Community-rooted
              </span>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">{t('footer.explore')}</h2>
            <ul className="mt-5 space-y-3 text-sm">
              {navigation.map((item) => (
                <li key={item.to}>
                  <Link className="transition-colors hover:text-gold-200" to={item.to}>
                    {t(`nav.${item.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Legal</h2>
            <ul className="mt-5 space-y-3 text-sm">
              {legalLinks.map((item) => (
                <li key={item.to}>
                  <Link className="transition-colors hover:text-gold-200" to={item.to}>
                    {t(`legal.${item.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">{t('footer.getInTouch')}</h2>
            <ul className="mt-5 space-y-4 text-sm text-brand-200">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden="true" />
                <span>{contactInfo.address}</span>
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden="true" />
                <a className="transition-colors hover:text-white" href={contactInfo.phoneHref}>
                  {contactInfo.phone}
                </a>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden="true" />
                <a className="transition-colors hover:text-white" href={`mailto:${contactInfo.email}`}>
                  {contactInfo.email}
                </a>
              </li>
            </ul>
            <Link
              to="/contact"
              className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-gold-200 transition-colors hover:text-white"
            >
              {t('actions.sendMessage')} <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-brand-800 pt-6 text-xs text-brand-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} Heritage Capital. {t('footer.rights')}</p>
        </div>
      </div>
    </footer>
  )
}

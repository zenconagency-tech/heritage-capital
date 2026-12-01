import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { investmentClasses } from '../data/investments'

const siteUrl =
  (import.meta.env.VITE_SITE_URL as string | undefined) ||
  'https://heritage-capital.zencon-agency.workers.dev'

const defaultDescription =
  'Heritage Capital offers personal banking, business banking, lending, and wealth guidance built for long-term confidence.'

type Meta = { title: string; description: string }

const home: Meta = {
  title: 'Heritage Capital — Banking for what lasts',
  description: defaultDescription,
}

const routeMeta: Record<string, Meta> = {
  '/': home,
  '/personal': {
    title: 'Personal Banking | Heritage Capital',
    description: 'Everyday banking with chequing, savings, and cards designed for steady financial progress.',
  },
  '/business': {
    title: 'Business Banking | Heritage Capital',
    description: 'Business banking, treasury, and lending built for owners and growing teams.',
  },
  '/loans': {
    title: 'Loans & Credit | Heritage Capital',
    description: 'Mortgages, personal, and business lending with clear terms and human guidance.',
  },
  '/investments': {
    title: 'Investments | Heritage Capital',
    description: 'Markets in one clear view — equities, funds, bonds, crypto, and more.',
  },
  '/wealth': {
    title: 'Wealth & Retirement | Heritage Capital',
    description: 'Wealth and retirement planning grounded in long-term, disciplined guidance.',
  },
  '/currencies': {
    title: 'Currencies | Heritage Capital',
    description: 'Live currency and FX views with multi-currency account display.',
  },
  '/about': {
    title: 'About | Heritage Capital',
    description: 'Who Heritage Capital is, and what banking for generations means to us.',
  },
  '/contact': {
    title: 'Contact | Heritage Capital',
    description: 'Talk to the Heritage Capital team about accounts, lending, and financial guidance.',
  },
  '/login': {
    title: 'Sign in | Heritage Capital',
    description: 'Sign in to your Heritage Capital account.',
  },
  '/dashboard': {
    title: 'Dashboard | Heritage Capital',
    description: 'A member dashboard with balances, holdings, and activity.',
  },
  '/privacy': {
    title: 'Privacy Policy | Heritage Capital',
    description: 'How Heritage Capital handles and protects your information.',
  },
  '/terms': {
    title: 'Terms of Use | Heritage Capital',
    description: 'The terms that govern use of the Heritage Capital website.',
  },
  '/accessibility': {
    title: 'Accessibility | Heritage Capital',
    description: 'Our commitment to an accessible experience for every visitor.',
  },
  '/disclosures': {
    title: 'Disclosures | Heritage Capital',
    description: 'Important disclosures about rates, products, and the limits of information shown.',
  },
  '/admin': {
    title: 'Admin | Heritage Capital',
    description: 'Manage Heritage Capital site content, rates, products, and members.',
  },
  '/admin/login': {
    title: 'Admin sign in | Heritage Capital',
    description: 'Sign in to the Heritage Capital admin area.',
  },
}

function resolveMeta(pathname: string): Meta {
  const direct = routeMeta[pathname]
  if (direct) return direct

  const match = pathname.match(/^\/investments\/([^/]+)\/?$/)
  if (match) {
    const assetClass = investmentClasses.find((item) => item.slug === match[1])
    if (assetClass) {
      return {
        title: `${assetClass.title} | Heritage Capital`,
        description: assetClass.description,
      }
    }
  }

  return home
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

function setCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

export function Seo() {
  const { pathname } = useLocation()

  useEffect(() => {
    const meta = resolveMeta(pathname)
    document.title = meta.title
    setMeta('name', 'description', meta.description)
    setMeta('property', 'og:title', meta.title)
    setMeta('property', 'og:description', meta.description)
    setMeta('property', 'og:url', `${siteUrl}${pathname}`)
    setCanonical(`${siteUrl}${pathname}`)
  }, [pathname])

  return null
}

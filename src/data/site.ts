import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CircleDollarSign,
  Clock3,
  CreditCard,
  Fingerprint,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Leaf,
  LockKeyhole,
  PiggyBank,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type NavItem = {
  label: string
  to: string
  key: string
}

export type ServiceItem = {
  title: string
  description: string
  icon: LucideIcon
  to: string
  cta: string
}

export type RateItem = {
  rate: string
  label: string
  product: string
  type: string
  note: string
  featured?: boolean
}

export type FeatureItem = {
  title: string
  description: string
  icon: LucideIcon
}

export type ProductItem = {
  title: string
  description: string
  icon: LucideIcon
  details: string[]
  to: string
}

export type Testimonial = {
  quote: string
  name: string
  role: string
  initials: string
}

export type FaqItem = {
  question: string
  answer: string
}

export type RateRowItem = {
  product: string
  rate: string
  term: string
  type: string
}

export const navigation: NavItem[] = [
  { label: 'Personal', to: '/personal', key: 'personal' },
  { label: 'Business', to: '/business', key: 'business' },
  { label: 'Lending', to: '/loans', key: 'lending' },
  { label: 'Invest', to: '/investments', key: 'invest' },
  { label: 'Wealth', to: '/wealth', key: 'wealth' },
  { label: 'Currencies', to: '/currencies', key: 'currencies' },
  { label: 'About', to: '/about', key: 'about' },
  { label: 'Contact', to: '/contact', key: 'contact' },
]

export const legalLinks: NavItem[] = [
  { label: 'Privacy', to: '/privacy', key: 'privacy' },
  { label: 'Terms', to: '/terms', key: 'terms' },
  { label: 'Accessibility', to: '/accessibility', key: 'accessibility' },
  { label: 'Disclosures', to: '/disclosures', key: 'disclosures' },
]

export const services: ServiceItem[] = [
  {
    title: 'Everyday Accounts',
    description:
      'Checking and savings that keep cash within reach while still putting it to work.',
    icon: PiggyBank,
    to: '/personal',
    cta: 'Explore accounts',
  },
  {
    title: 'Cards & Payments',
    description:
      'Cards with simple rewards, clear terms, and controls that live in your pocket.',
    icon: CreditCard,
    to: '/personal',
    cta: 'View cards',
  },
  {
    title: 'Borrowing',
    description:
      'Personal, auto, and home financing with rates and schedules you can actually plan around.',
    icon: Landmark,
    to: '/loans',
    cta: 'Compare loans',
  },
  {
    title: 'Business Tools',
    description:
      'Accounts, payments, and credit that help local companies steady cash flow and grow.',
    icon: BriefcaseBusiness,
    to: '/business',
    cta: 'See business tools',
  },
  {
    title: 'Planning & Investments',
    description:
      'Long-range guidance for retirement, education, and the legacy ahead.',
    icon: TrendingUp,
    to: '/wealth',
    cta: 'Plan your future',
  },
  {
    title: 'Our Story',
    description:
      'Meet the people and principles behind a bank that keeps decisions close to home.',
    icon: HeartHandshake,
    to: '/about',
    cta: 'Our story',
  },
]

export const rates: RateItem[] = [
  {
    rate: '4.25%',
    label: 'APY*',
    product: 'Heritage High-Yield Savings',
    type: 'Savings',
    note: 'No minimum balance',
    featured: true,
  },
  {
    rate: '3.90%',
    label: 'APY*',
    product: '18-Month Certificate',
    type: 'Certificates',
    note: 'Fixed rate term',
  },
  {
    rate: '2.75%',
    label: 'APR*',
    product: 'Heritage Cash Back Card',
    type: 'Credit',
    note: 'Introductory rate',
  },
  {
    rate: '6.49%',
    label: 'APR*',
    product: 'Personal Loan',
    type: 'Lending',
    note: 'Qualified borrowers',
  },
]

export const rateRows: RateRowItem[] = [
  { product: 'Heritage Checking', rate: '0.10%', term: 'Variable', type: 'APY' },
  { product: 'High-Yield Savings', rate: '4.25%', term: 'Variable', type: 'APY' },
  { product: '12-Month Certificate', rate: '3.65%', term: '12 months', type: 'APY' },
  { product: '18-Month Certificate', rate: '3.90%', term: '18 months', type: 'APY' },
  { product: 'Cash Back Card', rate: '2.75%', term: 'Introductory', type: 'APR' },
  { product: 'Personal Loan', rate: '6.49%', term: '24–60 months', type: 'APR' },
]

export const personalProducts: ProductItem[] = [
  {
    title: 'Heritage Everyday Checking',
    description: 'A clear, low-friction account for daily spending and bill pay.',
    icon: CreditCard,
    details: ['No monthly maintenance fee', 'Early direct deposit', 'Fee-free overdraft up to $100'],
    to: '/contact',
  },
  {
    title: 'High-Yield Savings',
    description: 'Put your reserves to work with a competitive variable rate.',
    icon: PiggyBank,
    details: ['4.25% APY*', 'No minimum to open', 'Unlimited transfers'],
    to: '/contact',
  },
  {
    title: 'Certificates',
    description: 'Lock in a fixed rate for a term that matches your timeline.',
    icon: LockKeyhole,
    details: ['3–60 month terms', 'Fixed rate certainty', 'Flexible maturity options'],
    to: '/contact',
  },
]

export const personalFeatures: FeatureItem[] = [
  {
    title: 'Banking that fits your day',
    description: 'Check balances, move money, and deposit checks from a clean mobile experience.',
    icon: Smartphone,
  },
  {
    title: 'Controls in your hands',
    description: 'Freeze cards, set alerts, and manage recurring payments in a few taps.',
    icon: LockKeyhole,
  },
  {
    title: 'Support when you need it',
    description: 'Real people, extended hours, and secure messages with quick response times.',
    icon: Clock3,
  },
  {
    title: 'Protection by default',
    description: 'Continuous monitoring and clear dispute flows help keep your money safe.',
    icon: ShieldCheck,
  },
]

export const businessProducts: ProductItem[] = [
  {
    title: 'Business Checking',
    description: 'Straightforward accounts for startups, shops, and established teams.',
    icon: Building2,
    details: ['Free ACH transfers', 'Cash deposit options', 'Integrated bill pay'],
    to: '/contact',
  },
  {
    title: 'Business Savings',
    description: 'Separate operating cash from reserves without slowing access.',
    icon: PiggyBank,
    details: ['Competitive yields', 'Instant transfers', 'No surprise fees'],
    to: '/contact',
  },
  {
    title: 'Merchant Services',
    description: 'Accept payments in store, online, and on the go with transparent pricing.',
    icon: CircleDollarSign,
    details: ['Card and mobile payments', 'Next-day funding options', 'Fraud tools included'],
    to: '/contact',
  },
]

export const businessFeatures: FeatureItem[] = [
  {
    title: 'Built for local business',
    description: 'A relationship team that understands seasonal cash flow and growth plans.',
    icon: Users,
  },
  {
    title: 'Cash management',
    description: 'Sweep accounts, positive pay, and approval workflows that scale with you.',
    icon: BadgeCheck,
  },
  {
    title: 'Funding pathways',
    description: 'Lines of credit and term loans when opportunity arrives unexpectedly.',
    icon: CircleDollarSign,
  },
  {
    title: 'Digital-first operations',
    description: 'Manage payroll, vendors, and approvals from a single secure workspace.',
    icon: Smartphone,
  },
]

export const loanProducts: ProductItem[] = [
  {
    title: 'Personal Loans',
    description: 'Financing for the projects that matter, with predictable monthly payments.',
    icon: CircleDollarSign,
    details: ['$2,000–$50,000', '24–60 month terms', 'No prepayment penalty'],
    to: '/contact',
  },
  {
    title: 'Auto Loans',
    description: 'Get behind the wheel with a rate that reflects your credit story.',
    icon: BadgeCheck,
    details: ['New and used vehicles', 'Up to 84 months', 'Fast prequalification'],
    to: '/contact',
  },
  {
    title: 'Home Loans',
    description: 'Guidance from application to closing, with clear milestones along the way.',
    icon: Landmark,
    details: ['Fixed and adjustable rates', 'Purchase and refinance', 'Local loan specialists'],
    to: '/contact',
  },
  {
    title: 'Home Equity',
    description: 'Use the value in your home for renovations, consolidation, or plans ahead.',
    icon: Leaf,
    details: ['HELOC and fixed options', 'Competitive rates', 'Flexible draws'],
    to: '/contact',
  },
]

export const responsibleLending: FeatureItem[] = [
  {
    title: 'Clear terms',
    description: 'You see the full payment schedule before you commit.',
    icon: ShieldCheck,
  },
  {
    title: 'Fair review',
    description: 'Every application is reviewed with consistent, documented criteria.',
    icon: BadgeCheck,
  },
  {
    title: 'Real guidance',
    description: 'A specialist explains options so you can choose with confidence.',
    icon: HeartHandshake,
  },
]

export const wealthServices: ProductItem[] = [
  {
    title: 'Retirement Planning',
    description: 'Turn retirement savings into a clear, repeatable plan for the years ahead.',
    icon: TrendingUp,
    details: ['IRAs and 401(k) rollovers', 'Income planning', 'Annual reviews'],
    to: '/contact',
  },
  {
    title: 'Education Savings',
    description: 'Plan for tuition without losing sight of your own financial goals.',
    icon: GraduationCap,
    details: ['529 plans', 'Automatic contributions', 'Tax-aware strategies'],
    to: '/contact',
  },
  {
    title: 'Managed Portfolios',
    description: 'Diversified investments aligned to your time horizon and risk comfort.',
    icon: Sparkles,
    details: ['Goal-based allocation', 'Low-cost funds', 'Ongoing rebalancing'],
    to: '/contact',
  },
  {
    title: 'Estate & Legacy',
    description: 'Coordinate beneficiaries, documents, and wishes across generations.',
    icon: HeartHandshake,
    details: ['Beneficiary reviews', 'Legacy planning', 'Family conversations'],
    to: '/contact',
  },
]

export const wealthProcess: FeatureItem[] = [
  {
    title: 'Listen first',
    description: 'We start with your goals, timeline, and what peace of mind looks like.',
    icon: HeartHandshake,
  },
  {
    title: 'Build the plan',
    description: 'You get a written roadmap with clear steps and tradeoffs.',
    icon: Sparkles,
  },
  {
    title: 'Review together',
    description: 'Regular check-ins keep the plan aligned with life as it changes.',
    icon: TrendingUp,
  },
]

export const principles: FeatureItem[] = [
  {
    title: 'Relationships over transactions',
    description: 'We measure success by the goals you reach, not the products we sell.',
    icon: Fingerprint,
  },
  {
    title: 'Plain-language guidance',
    description: 'No jargon walls. Just clear explanations and honest recommendations.',
    icon: Sparkles,
  },
  {
    title: 'Community at the center',
    description: 'Local decisions, local partnerships, and a stake in the place we share.',
    icon: Users,
  },
  {
    title: 'Built for the long view',
    description: 'Prudent choices today that still serve you and your family tomorrow.',
    icon: Leaf,
  },
]

export const stats = [
  { value: '75K+', label: 'Members served' },
  { value: '$3.1B', label: 'Assets guided' },
  { value: '4.9/5', label: 'Member rating' },
  { value: '24/7', label: 'Digital support' },
]

export const testimonials: Testimonial[] = [
  {
    quote:
      'Opening our business account felt like gaining a finance team. The questions were answered before we had to ask.',
    name: 'Maya R.',
    role: 'Owner, Northline Coffee',
    initials: 'MR',
  },
  {
    quote:
      'For the first time, our savings, loan, and retirement plan all make sense together. That clarity is worth a lot.',
    name: 'Daniel K.',
    role: 'Heritage member since 2019',
    initials: 'DK',
  },
  {
    quote:
      'The mobile app is quick, but the people are the reason we stayed. Every call has been with someone who actually helps.',
    name: 'Priya S.',
    role: 'Heritage member since 2021',
    initials: 'PS',
  },
]

export const faqs: FaqItem[] = [
  {
    question: 'Can I open an account entirely online?',
    answer:
      'Yes. Most personal and business accounts can be opened online in about eight minutes. Have a government ID and your tax identification details ready.',
  },
  {
    question: 'What do I need to apply for a loan?',
    answer:
      'You will typically need identification, proof of income, and details about the purchase or project. Prequalification will not affect your credit score.',
  },
  {
    question: 'Are the displayed rates guaranteed?',
    answer:
      'Rates shown are illustrative and may change with market conditions and credit qualification. The full terms are provided before you apply.',
  },
  {
    question: 'How do I reach a person?',
    answer:
      'Call +1 (800) HERITAGE during branch hours or send a secure message any time. Support responds to messages within one business day.',
  },
]

export const contactInfo = {
  phone: '+1 (800) HERITAGE',
  phoneHref: 'tel:+180043744823',
  email: 'hello@heritagecapital.example',
  address: '1401 Walnut Street, Suite 400, Boulder, CO 80302',
  hours: 'Mon–Fri, 9:00 AM–5:00 PM MT',
  routing: 'Provided securely at account opening',
}

export type ContactInfo = typeof contactInfo

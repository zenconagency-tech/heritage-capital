import { useEffect, useState } from 'react'
import { Check, Clock3, Mail, MapPin, Phone, Quote, ShieldCheck, Smartphone, Sparkles, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../components/Button'
import { CtaBanner } from '../components/CtaBanner'
import { FeatureGrid } from '../components/FeatureGrid'
import { InvestmentPlans } from '../components/InvestmentPlans'
import { RateCard } from '../components/RateCard'
import { SectionHeading } from '../components/SectionHeading'
import { ServiceCard } from '../components/ServiceCard'
import { StatsStrip } from '../components/StatsStrip'
import { useAuth } from '../context/authStore'
import { useContent } from '../context/contentStore'
import { useCurrency } from '../context/currencyStore'
import { principles, testimonials } from '../data/site'
import { fetchMemberInvestments, fetchMemberStatus } from '../services/contentApi'

const chartBars = [38, 52, 44, 70, 58, 82, 94]

function HeroDashboard() {
  const { t } = useTranslation()
  const { session } = useAuth()
  const { format } = useCurrency()
  const [balanceState, setBalanceState] = useState<{ email: string; balance: number } | null>(null)

  useEffect(() => {
    const email = session?.email?.trim().toLowerCase()
    if (!email) return

    let active = true
    Promise.all([fetchMemberStatus(email), fetchMemberInvestments(email)]).then(([status, investments]) => {
      if (!active) return
      const cryptoTotal = investments.reduce((sum, holding) => sum + (Number(holding.valueUsd) || 0), 0)
      setBalanceState({ email, balance: (Number(status.balance) || 0) + cryptoTotal })
    })

    return () => {
      active = false
    }
  }, [session?.email])

  const sessionEmail = session?.email?.trim().toLowerCase()
  const balance = balanceState && balanceState.email === sessionEmail ? balanceState.balance : null

  return (
    <div className="relative">
      <div className="absolute -inset-8 rounded-full bg-gold-400/10 blur-3xl" aria-hidden="true" />
      <div className="relative rounded-[2rem] border border-white/15 bg-white p-6 text-brand-950 shadow-soft sm:p-8">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-500">
            Heritage dashboard
          </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700">
              <span className="size-2 rounded-full bg-brand-500" aria-hidden="true" />
              {t('invest.live')}
            </span>
        </div>

        <div className="mt-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-brand-500">Total balance</p>
            <p className="mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              {balance !== null ? format(balance) : '••••••'}
            </p>
          </div>
          <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <TrendingUp className="size-6" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-8 flex h-28 items-end gap-2" aria-hidden="true">
          {chartBars.map((height, index) => (
            <div key={index} className="relative h-full flex-1 overflow-hidden rounded-t-lg bg-brand-100">
              <div
                className={`absolute right-0 bottom-0 left-0 rounded-t-lg ${
                  index === chartBars.length - 1 ? 'bg-gold-300' : 'bg-brand-500'
                }`}
                style={{ height: `${height}%` }}
              />
            </div>
          ))}
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-brand-100 p-4">
            <Smartphone className="size-5 text-brand-600" aria-hidden="true" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-brand-500">
              Mobile deposit
            </p>
            <p className="mt-1 text-sm font-semibold">Available now</p>
          </div>
          <div className="rounded-2xl border border-brand-100 p-4">
            <ShieldCheck className="size-5 text-brand-600" aria-hidden="true" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-brand-500">
              Card controls
            </p>
            <p className="mt-1 text-sm font-semibold">You're in charge</p>
          </div>
        </div>

        <div className="mt-6 border-t border-brand-100 pt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
            Recent activity
          </p>
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="font-medium">Payroll deposit</span>
            <span className="font-semibold text-brand-700">Posted</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="font-medium">Heritage Savings</span>
            <span className="font-semibold">Posted</span>
          </div>
        </div>
      </div>

      <div className="absolute -right-3 -bottom-6 max-w-[220px] rounded-2xl border border-gold-200 bg-gold-50 p-4 shadow-card sm:-right-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
          Support rating
        </p>
        <p className="mt-1 font-display text-lg font-semibold text-brand-950">4.9/5 rating</p>
        <p className="mt-1 text-xs text-brand-600">From 1,200+ recent reviews</p>
      </div>
    </div>
  )
}

export function Home() {
  const { t } = useTranslation()
  const { contactInfo, rates, services } = useContent()

  return (
    <>
      <section className="relative overflow-hidden bg-brand-950 text-white">
        <picture className="pointer-events-none absolute inset-0 block" aria-hidden="true">
          <source
            type="image/avif"
            srcSet="/images/hero-heritage-v3-640.avif 640w, /images/hero-heritage-v3-960.avif 960w, /images/hero-heritage-v3-1342.avif 1342w, /images/hero-heritage-v3-1920.avif 1920w, /images/hero-heritage-v3-2560.avif 2560w"
            sizes="100vw"
          />
          <source
            type="image/webp"
            srcSet="/images/hero-heritage-v3-640.webp 640w, /images/hero-heritage-v3-960.webp 960w, /images/hero-heritage-v3-1342.webp 1342w, /images/hero-heritage-v3-1920.webp 1920w, /images/hero-heritage-v3-2560.webp 2560w"
            sizes="100vw"
          />
          <img
            src="/images/hero-heritage-v3-1920.webp"
            alt=""
            width={2560}
            height={1434}
            fetchPriority="high"
            loading="eager"
            decoding="sync"
            className="h-full w-full object-cover object-center opacity-90 contrast-[1.08] brightness-[1.03] saturate-[1.06]"
          />
        </picture>
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-950 via-brand-950/65 to-brand-950/5"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/5 to-brand-950/15"
          aria-hidden="true"
        />
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="container-page relative grid gap-12 py-16 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-200">
              <Sparkles className="size-4" aria-hidden="true" />
              {t('home.badge')}
            </span>
            <h1 className="mt-7 text-4xl leading-[1.04] font-semibold tracking-tight sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
              {t('home.titleA')}{' '}
              <span className="text-gold-300">{t('home.titleB')}</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-brand-100 sm:text-lg sm:leading-8">
              {t('home.heroDesc')}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button to="/register" variant="light" size="lg" showArrow>
                {t('actions.openAccount')}
              </Button>
              <Button
                to="/personal"
                variant="ghost"
                size="lg"
                className="text-white hover:bg-white/10"
              >
                {t('actions.exploreBanking')}
              </Button>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-brand-200">
              <span className="inline-flex items-center gap-2">
                <Check className="size-4 text-gold-300" aria-hidden="true" />
                {t('home.benefit1')}
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="size-4 text-gold-300" aria-hidden="true" />
                {t('home.benefit2')}
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="size-4 text-gold-300" aria-hidden="true" />
                {t('home.benefit3')}
              </span>
            </div>
          </div>
          <HeroDashboard />
        </div>
      </section>

      <StatsStrip />

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow={t('home.ratesEyebrow')}
          title={t('home.ratesTitle')}
          description={t('home.ratesDesc')}
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {rates.map((rate) => (
            <RateCard key={rate.product} {...rate} />
          ))}
        </div>
        <p className="mt-6 text-xs leading-5 text-brand-500">
          *Annual Percentage Yield/Annual Percentage Rate shown for illustration. Rates are subject
          to change and may vary by qualification and term. Full disclosures provided before
          account opening.
        </p>
      </section>

      <section className="bg-brand-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="Investment plans"
            title="Put your capital to work."
            description="Choose a tiered plan with clear daily returns, then open an investment account to get started."
            align="center"
          />
          <div className="mt-10">
            <InvestmentPlans />
          </div>
        </div>
      </section>

      <section className="bg-sand-50 py-20 sm:py-24">
        <div className="container-page">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow={t('home.servicesEyebrow')}
              title={t('home.servicesTitle')}
              description={t('home.servicesDesc')}
            />
            <Button to="/contact" variant="secondary" showArrow>
              {t('actions.findYourFit')}
            </Button>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="relative min-h-[340px] overflow-hidden rounded-[2rem] bg-brand-950 sm:col-span-2 lg:col-span-1 lg:row-span-2">
              <picture className="pointer-events-none absolute inset-0 block" aria-hidden="true">
                <source
                  type="image/avif"
                  srcSet="/images/services-heritage-480.avif 480w, /images/services-heritage-720.avif 720w, /images/services-heritage-1080.avif 1080w, /images/services-heritage-1440.avif 1440w"
                  sizes="(min-width: 1024px) 33vw, 100vw"
                />
                <source
                  type="image/webp"
                  srcSet="/images/services-heritage-480.webp 480w, /images/services-heritage-720.webp 720w, /images/services-heritage-1080.webp 1080w, /images/services-heritage-1440.webp 1440w"
                  sizes="(min-width: 1024px) 33vw, 100vw"
                />
                <img
                  src="/images/services-heritage-1080.webp"
                  alt=""
                  width={5158}
                  height={3430}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
              </picture>
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-950/80 via-brand-950/10 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute top-6 left-6 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md">
                Heritage Capital
              </div>
            </div>
            {services.map((service, index) => (
              <div key={service.title} className={index === services.length - 1 ? 'sm:col-span-2 lg:col-span-3' : ''}>
                <ServiceCard {...service} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="grid overflow-hidden rounded-[2rem] shadow-soft lg:grid-cols-2">
          <div className="hero-grid bg-brand-950 p-10 text-white sm:p-12">
            <p className="eyebrow text-gold-300">{t('home.onboardingEyebrow')}</p>
            <h2 className="mt-3 text-3xl leading-tight font-semibold sm:text-4xl">
              {t('home.onboardingTitle')}
            </h2>
            <p className="mt-4 text-base leading-7 text-brand-100">
              {t('home.onboardingDesc')}
            </p>
            <ul className="mt-8 space-y-4 text-sm text-brand-100">
              {[
                'Digital banking that just works',
                'Alerts and controls from day one',
                'A specialist who knows your name',
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="grid size-6 place-items-center rounded-full bg-white/10 text-gold-200">
                    <Check className="size-3.5" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <Button to="/contact" variant="light" className="mt-9" showArrow>
              {t('actions.getStarted')}
            </Button>
          </div>
          <div className="relative flex min-h-[480px] flex-col justify-end overflow-hidden bg-brand-950 p-10 text-white sm:p-12">
            <picture className="pointer-events-none absolute inset-0 block" aria-hidden="true">
              <source
                type="image/avif"
                srcSet="/images/editorial-heritage-480.avif 480w, /images/editorial-heritage-720.avif 720w, /images/editorial-heritage-1080.avif 1080w"
                sizes="(min-width: 1024px) 50vw, 100vw"
              />
              <source
                type="image/webp"
                srcSet="/images/editorial-heritage-480.webp 480w, /images/editorial-heritage-720.webp 720w, /images/editorial-heritage-1080.webp 1080w"
                sizes="(min-width: 1024px) 50vw, 100vw"
              />
              <img
                src="/images/editorial-heritage-720.webp"
                alt=""
                width={1080}
                height={1350}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            </picture>
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/55 to-brand-950/10"
              aria-hidden="true"
            />
            <div className="relative">
              <p className="font-display text-6xl font-semibold text-white">08</p>
              <p className="mt-2 text-sm font-semibold uppercase tracking-[0.18em] text-gold-200">
                Minutes to open
              </p>
              <p className="mt-6 max-w-md text-base leading-7 text-brand-100">
                Our application asks only for what we need, then shows you exactly what happens next.
                No mystery steps and no pressure to buy more than you need.
              </p>
              <div className="mt-10 grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md">
                  <p className="font-display text-2xl font-semibold text-white">$0</p>
                  <p className="mt-1 text-xs text-brand-100">Monthly maintenance</p>
                </div>
                <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md">
                  <p className="font-display text-2xl font-semibold text-white">24/7</p>
                  <p className="mt-1 text-xs text-brand-100">Digital access</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page pb-20 sm:pb-24">
        <SectionHeading
          eyebrow={t('home.approachEyebrow')}
          title={t('home.approachTitle')}
          description={t('home.approachDesc')}
          align="center"
        />
        <div className="mt-10">
          <FeatureGrid items={principles} columns={4} tone="soft" />
        </div>
      </section>

      <section className="bg-brand-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow={t('home.storiesEyebrow')}
            title={t('home.storiesTitle')}
            description={t('home.storiesDesc')}
            align="center"
          />
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {testimonials.map(({ quote, name, role, initials }) => (
              <figure key={name} className="surface-card flex h-full flex-col p-7">
                <Quote className="size-8 text-gold-400" aria-hidden="true" />
                <blockquote className="mt-5 flex-1 text-base leading-7 text-brand-700">
                  “{quote}”
                </blockquote>
                <figcaption className="mt-7 flex items-center gap-3 border-t border-brand-100 pt-5">
                  <span className="grid size-10 place-items-center rounded-full bg-brand-950 text-xs font-semibold text-gold-200">
                    {initials}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-brand-950">{name}</span>
                    <span className="block text-xs text-brand-500">{role}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-brand-950 text-white">
          <picture className="pointer-events-none absolute inset-0 block" aria-hidden="true">
            <source
              type="image/avif"
              srcSet="/images/contact-heritage-640.avif 640w, /images/contact-heritage-960.avif 960w, /images/contact-heritage-1342.avif 1342w, /images/contact-heritage-1920.avif 1920w, /images/contact-heritage-2560.avif 2560w"
              sizes="(min-width: 1280px) 1152px, 100vw"
            />
            <source
              type="image/webp"
              srcSet="/images/contact-heritage-640.webp 640w, /images/contact-heritage-960.webp 960w, /images/contact-heritage-1342.webp 1342w, /images/contact-heritage-1920.webp 1920w, /images/contact-heritage-2560.webp 2560w"
              sizes="(min-width: 1280px) 1152px, 100vw"
            />
            <img
              src="/images/contact-heritage-1920.webp"
              alt=""
              width={6067}
              height={3467}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          </picture>
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-950/95 via-brand-950/55 to-brand-950/10"
            aria-hidden="true"
          />
          <div className="relative grid gap-8 p-10 sm:p-12 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="eyebrow text-gold-300">{t('home.contactEyebrow')}</p>
              <h2 className="mt-3 max-w-2xl text-3xl leading-tight font-semibold sm:text-4xl">
                {t('home.contactTitle')}
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-brand-100">
                {t('home.contactDesc')}
              </p>
            </div>
            <Button
              to="/contact"
              variant="light"
              className="justify-self-start lg:justify-self-end"
              showArrow
            >
              {t('actions.talkSpecialist')}
            </Button>
          </div>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="surface-card p-6">
            <Clock3 className="size-6 text-brand-600" aria-hidden="true" />
            <h3 className="mt-4 text-lg font-semibold">At the branch</h3>
            <p className="mt-2 text-sm text-brand-600">{contactInfo.hours}</p>
            <p className="text-sm text-brand-600">Saturday, 9:00 AM–1:00 PM MT</p>
          </div>
          <div className="surface-card p-6">
            <Phone className="size-6 text-brand-600" aria-hidden="true" />
            <h3 className="mt-4 text-lg font-semibold">By phone</h3>
            <p className="mt-2 text-sm text-brand-600">{contactInfo.phone}</p>
            <p className="text-sm text-brand-600">A real person, seven days a week</p>
          </div>
          <div className="surface-card p-6">
            <Mail className="size-6 text-brand-600" aria-hidden="true" />
            <h3 className="mt-4 text-lg font-semibold">In your inbox</h3>
            <p className="mt-2 text-sm text-brand-600">{contactInfo.email}</p>
            <p className="text-sm text-brand-600">A thoughtful reply within one business day</p>
          </div>
        </div>
        <p className="mt-6 flex items-center gap-2 text-sm text-brand-600">
          <MapPin className="size-4 text-brand-500" aria-hidden="true" />
          {contactInfo.address}
        </p>
      </section>

      <CtaBanner
        title={t('home.ctaTitle')}
        description={t('home.ctaDesc')}
        primaryLabel={t('actions.openAccount')}
        primaryTo="/contact"
        secondaryLabel={t('nav.about')}
        secondaryTo="/about"
      />
    </>
  )
}

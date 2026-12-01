import { useParams } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../components/Button'
import { CtaBanner } from '../components/CtaBanner'
import { MarketTable } from '../components/MarketTable'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { investmentClasses } from '../data/investments'
import { NotFound } from './NotFound'

export function InvestmentClass() {
  const { classSlug } = useParams()
  const { t } = useTranslation()
  const investmentClass = investmentClasses.find((item) => item.slug === classSlug)

  if (!investmentClass) return <NotFound />

  const Icon = investmentClass.icon

  return (
    <>
      <PageHero
        eyebrow={t('invest.eyebrow')}
        title={investmentClass.title}
        description={investmentClass.description}
        crumb={investmentClass.title}
      >
        <Button to="/contact" showArrow>
          {t('actions.talkSpecialist')}
        </Button>
        <Button to="/investments" variant="secondary">
          {t('invest.explore')}
        </Button>
      </PageHero>

      <section className="container-page py-16 sm:py-20">
        <div className="grid gap-5 lg:grid-cols-4">
          <div className="surface-card p-6 lg:col-span-2">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              <Icon className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-2xl font-semibold">{investmentClass.tagline}</h2>
            <p className="mt-3 leading-7 text-brand-600">
              Research first, act with intention. This market view keeps pricing, exposure, and risk
              context together in one place.
            </p>
          </div>
          {[
            [t('invest.risk'), investmentClass.risk],
            [t('invest.horizon'), investmentClass.horizon],
            [t('invest.coverage'), investmentClass.coverage],
          ].map(([label, value]) => (
            <div key={label} className="surface-card p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
                {label}
              </p>
              <p className="mt-3 font-display text-2xl font-semibold text-brand-950">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-sand-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow={t('invest.marketTitle')}
            title={`${investmentClass.title} market watch`}
            description={t('invest.marketDesc')}
          />
          <div className="mt-10">
            <MarketTable assetClass={investmentClass.slug} />
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow">Before you trade</p>
            <h2 className="mt-3 text-3xl font-semibold">Know the rules of the road.</h2>
            <p className="mt-4 leading-8 text-brand-700">
              Suitability, liquidity, and leverage all matter. Review the full disclosure package and
              speak with a licensed professional before committing capital.
            </p>
          </div>
          <div className="rounded-3xl bg-brand-950 p-8 text-white">
            <ShieldCheck className="size-8 text-gold-300" aria-hidden="true" />
            <p className="mt-6 text-sm leading-7 text-brand-100">{t('invest.disclaimer')}</p>
            <Button to="/disclosures" variant="light" className="mt-7" showArrow>
              {t('legal.disclosures')}
            </Button>
          </div>
        </div>
      </section>

      <CtaBanner
        title="Build an investment plan that fits."
        description="Connect with our team to align your market choices with your goals and risk comfort."
        primaryLabel={t('actions.talkSpecialist')}
        primaryTo="/contact"
        secondaryLabel={t('nav.wealth')}
        secondaryTo="/wealth"
      />
    </>
  )
}

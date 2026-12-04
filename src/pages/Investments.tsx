import { ArrowUpRight, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../components/Button'
import { CtaBanner } from '../components/CtaBanner'
import { MarketTable } from '../components/MarketTable'
import { PageHero } from '../components/PageHero'
import { PortfolioSummary } from '../components/PortfolioSummary'
import { SectionHeading } from '../components/SectionHeading'
import { investmentClasses } from '../data/investments'
import { pageHeroes } from '../data/pageHeroes'

export function Investments() {
  const { t } = useTranslation()

  return (
    <>
      <PageHero
        image={pageHeroes.investments}
        eyebrow={t('invest.eyebrow')}
        title={t('invest.title')}
        description={t('invest.desc')}
        crumb={t('invest.eyebrow')}
      >
        <Button to="/contact" variant="light" showArrow>
          {t('actions.talkSpecialist')}
        </Button>
        <Button to="/currencies" variant="onImage">
          {t('nav.currencies')}
        </Button>
      </PageHero>

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow={t('invest.explore')}
          title="Choose your market."
          description="Every asset class has its own rhythm, risks, and time horizon. Start with the one that fits your plan."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {investmentClasses.map(({ slug, title, tagline, description, icon: Icon, risk, horizon, coverage }) => (
            <Link
              key={slug}
              to={`/investments/${slug}`}
              className="surface-card group flex h-full flex-col p-6 transition-all hover:-translate-y-1 hover:border-brand-300 hover:shadow-soft"
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-950 group-hover:text-gold-200">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-brand-950">{title}</h3>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-brand-500">
                {tagline}
              </p>
              <p className="mt-3 flex-1 text-sm leading-7 text-brand-600">{description}</p>
              <dl className="mt-5 space-y-2 border-t border-brand-100 pt-4 text-xs text-brand-600">
                <div className="flex justify-between gap-3">
                  <dt>{t('invest.risk')}</dt>
                  <dd className="font-semibold text-brand-800">{risk}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>{t('invest.horizon')}</dt>
                  <dd className="font-semibold text-brand-800">{horizon}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>{t('invest.coverage')}</dt>
                  <dd className="font-semibold text-brand-800">{coverage}</dd>
                </div>
              </dl>
              <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
                {t('invest.viewClass')}
                <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-sand-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow={t('invest.marketTitle')}
            title="See the numbers behind the story."
            description={t('invest.marketDesc')}
          />
          <div className="mt-10">
            <MarketTable />
          </div>
          <p className="mt-5 text-xs leading-5 text-brand-500">{t('invest.disclaimer')}</p>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow={t('invest.portfolioTitle')}
            title="A portfolio you can actually read."
            description={t('invest.portfolioDesc')}
          />
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
            <ShieldCheck className="size-4" aria-hidden="true" />
            {t('invest.sample')}
          </span>
        </div>
        <div className="mt-10">
          <PortfolioSummary />
        </div>
      </section>

      <CtaBanner
        title="Invest with a clear plan."
        description="Talk with our team about goals, risk comfort, and which markets deserve your attention."
        primaryLabel={t('actions.talkSpecialist')}
        primaryTo="/contact"
        secondaryLabel={t('nav.wealth')}
        secondaryTo="/wealth"
      />
    </>
  )
}

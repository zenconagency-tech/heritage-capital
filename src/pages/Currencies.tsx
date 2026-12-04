import { Globe2, Landmark } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CtaBanner } from '../components/CtaBanner'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { useCurrency } from '../context/currencyStore'
import { currencies } from '../data/currencies'
import { pageHeroes } from '../data/pageHeroes'

const balancesUsd = [
  { code: 'USD', amountUsd: 24580.32 },
  { code: 'EUR', amountUsd: 8120.5 },
  { code: 'GBP', amountUsd: 3640.18 },
  { code: 'JPY', amountUsd: 925000 },
  { code: 'CHF', amountUsd: 2480.75 },
  { code: 'CAD', amountUsd: 5120.4 },
  { code: 'AUD', amountUsd: 4380.9 },
  { code: 'BTC', amountUsd: 0.38 },
] as const

export function Currencies() {
  const { t } = useTranslation()
  const { format, convertFromUsd, rates, selected } = useCurrency()

  return (
    <>
      <PageHero
        image={pageHeroes.currencies}
        eyebrow={t('currency.eyebrow')}
        title={t('currency.title')}
        description={t('currency.desc')}
        crumb={t('nav.currencies')}
      />

      <section className="container-page py-20 sm:py-24">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow={t('currency.balances')}
            title="One balance sheet, every currency."
            description={t('currency.conversionNote')}
          />
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
            <Globe2 className="size-4" aria-hidden="true" />
            {t('currency.switcher')}: {selected}
          </span>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {balancesUsd.map((balance) => {
            const currency = currencies.find((item) => item.code === balance.code)
            if (!currency) return null
            const isActive = selected === balance.code

            return (
              <article
                key={balance.code}
                className={`rounded-3xl border p-6 shadow-card ${
                  isActive ? 'border-brand-700 bg-brand-950 text-white' : 'border-brand-100 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p
                    className={`text-xs font-semibold uppercase tracking-[0.16em] ${
                      isActive ? 'text-gold-200' : 'text-brand-500'
                    }`}
                  >
                    {currency.code}
                  </p>
                  {isActive && <span className="rounded-full bg-white/10 px-2 py-1 text-[10px] font-semibold">Active</span>}
                </div>
                <p className={`mt-5 font-display text-3xl font-semibold ${isActive ? 'text-white' : 'text-brand-950'}`}>
                  {format(balance.amountUsd, balance.code)}
                </p>
                <p className={`mt-2 text-sm ${isActive ? 'text-brand-100' : 'text-brand-600'}`}>
                  {currency.name}
                </p>
              </article>
            )
          })}
        </div>
      </section>

      <section className="bg-sand-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow={t('currency.rates')}
            title="Rates in plain view."
            description={t('currency.sampleRates')}
          />
          <div className="surface-card mt-10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
                  <tr>
                    <th scope="col" className="px-6 py-4">Currency</th>
                    <th scope="col" className="px-6 py-4">1 USD equals</th>
                    <th scope="col" className="px-6 py-4">Rate basis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-100">
                  {currencies.map((currency) => (
                    <tr key={currency.code} className="transition-colors hover:bg-white">
                      <th scope="row" className="px-6 py-4 font-semibold text-brand-950">
                        {currency.code}
                      </th>
                      <td className="px-6 py-4 font-semibold text-brand-700">
                        {convertFromUsd(1, currency.code).toLocaleString(currency.locale, {
                          maximumFractionDigits: currency.decimals,
                        })}{' '}
                        {currency.code}
                      </td>
                      <td className="px-6 py-4 text-brand-600">
                        {rates[currency.code].toFixed(currency.code === 'BTC' ? 8 : 4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <Landmark className="size-8 text-brand-600" aria-hidden="true" />
            <h2 className="mt-6 text-3xl font-semibold">Spend, save, and invest across borders.</h2>
            <p className="mt-4 leading-8 text-brand-700">
              Hold funds in multiple currencies, see one consolidated view, and switch the display
              language from anywhere in the experience.
            </p>
          </div>
          <div className="rounded-3xl bg-brand-950 p-8 text-white">
            <p className="eyebrow text-gold-300">Global by default</p>
            <p className="mt-4 text-sm leading-7 text-brand-100">
              {currencies.length} currencies supported, with a provider-ready rate adapter for live
              production data.
            </p>
          </div>
        </div>
      </section>

      <CtaBanner
        title="Ready to go global?"
        description="Talk with our team about multi-currency accounts and cross-border investing."
        primaryLabel={t('actions.talkSpecialist')}
        primaryTo="/contact"
        secondaryLabel={t('invest.eyebrow')}
        secondaryTo="/investments"
      />
    </>
  )
}

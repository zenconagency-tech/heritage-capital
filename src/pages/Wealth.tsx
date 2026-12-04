import { ShieldCheck, TrendingUp } from 'lucide-react'
import { Button } from '../components/Button'
import { CtaBanner } from '../components/CtaBanner'
import { FeatureGrid } from '../components/FeatureGrid'
import { PageHero } from '../components/PageHero'
import { ProductGrid } from '../components/ProductGrid'
import { SectionHeading } from '../components/SectionHeading'
import { useContent } from '../context/contentStore'
import { wealthProcess } from '../data/site'
import { pageHeroes } from '../data/pageHeroes'

export function Wealth() {
  const { wealthServices } = useContent()
  return (
    <>
      <PageHero
        image={pageHeroes.wealth}
        eyebrow="Wealth & retirement"
        title="A plan for the life you're creating."
        description="Thoughtful guidance, diversified investments, and regular check-ins that keep your long-term goals in view."
        crumb="Wealth"
      >
        <Button to="/contact" variant="light" showArrow>
          Schedule a conversation
        </Button>
        <Button to="/about" variant="onImage">
          Our approach
        </Button>
      </PageHero>

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="Planning services"
          title="Guidance for every stage."
          description="Whether you're starting early, catching up, or planning for retirement income, we meet you where you are."
        />
        <div className="mt-10">
          <ProductGrid items={wealthServices} />
        </div>
      </section>

      <section className="bg-sand-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="Our process"
            title="A plan you can understand and revisit."
            description="No dense jargon. Just a clear written roadmap that evolves as your life changes."
            align="center"
          />
          <div className="mt-10">
            <FeatureGrid items={wealthProcess} columns={3} />
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="grid overflow-hidden rounded-[2rem] border border-brand-100 shadow-card lg:grid-cols-2">
          <div className="bg-brand-50 p-10 sm:p-12">
            <TrendingUp className="size-8 text-brand-600" aria-hidden="true" />
            <h2 className="mt-6 text-3xl font-semibold">Investing with intention.</h2>
            <p className="mt-4 leading-7 text-brand-700">
              Portfolios are built around your time horizon, goals, and comfort with risk—not a
              one-size-fits-all model.
            </p>
            <ul className="mt-7 space-y-3 text-sm text-brand-700">
              {['Goal-based allocation', 'Low-cost diversified funds', 'Scheduled rebalancing'].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-gold-400" aria-hidden="true" />
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>
          <div className="bg-white p-10 sm:p-12">
            <ShieldCheck className="size-8 text-brand-600" aria-hidden="true" />
            <h2 className="mt-6 text-3xl font-semibold">Clarity at every review.</h2>
            <p className="mt-4 leading-7 text-brand-700">
              Meet regularly to review progress, adjust for major life changes, and make sure your
              plan still reflects what matters most.
            </p>
            <Button to="/contact" className="mt-8" showArrow>
              Talk with an advisor
            </Button>
          </div>
        </div>
        <p className="mt-6 text-xs leading-5 text-brand-500">
          Investment products involve risk, including possible loss of principal. Past performance
          does not guarantee future results. Education and planning content is general information,
          not personalized investment, tax, or legal advice.
        </p>
      </section>

      <CtaBanner
        title="Plan with the long view in mind."
        description="Start with a conversation about your goals and leave with a clearer path forward."
        primaryLabel="Schedule a conversation"
        primaryTo="/contact"
        secondaryLabel="Explore personal banking"
        secondaryTo="/personal"
      />
    </>
  )
}

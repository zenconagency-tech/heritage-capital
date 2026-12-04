import { Button } from '../components/Button'
import { CtaBanner } from '../components/CtaBanner'
import { FeatureGrid } from '../components/FeatureGrid'
import { PageHero } from '../components/PageHero'
import { ProductGrid } from '../components/ProductGrid'
import { SectionHeading } from '../components/SectionHeading'
import { useContent } from '../context/contentStore'
import { businessFeatures } from '../data/site'
import { pageHeroes } from '../data/pageHeroes'

export function Business() {
  const { businessProducts } = useContent()
  return (
    <>
      <PageHero
        image={pageHeroes.business}
        eyebrow="Business banking"
        title="Banking built for the work you're building."
        description="Accounts, payments, and credit that help local businesses manage today and plan for what's next."
        crumb="Business"
      >
        <Button to="/contact" variant="light" showArrow>
          Talk to a specialist
        </Button>
        <Button to="/loans" variant="onImage">
          Explore business loans
        </Button>
      </PageHero>

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="Business essentials"
          title="The right tools, without the runaround."
          description="Open an account, move money, and accept payments with a partner that understands how local business works."
        />
        <div className="mt-10">
          <ProductGrid items={businessProducts} />
        </div>
      </section>

      <section className="bg-sand-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="Why businesses choose us"
            title="A relationship, not just a bank account."
            description="Real people, practical tools, and decisions made close to the communities we serve."
            align="center"
          />
          <div className="mt-10">
            <FeatureGrid items={businessFeatures} columns={4} />
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="surface-card p-8 sm:p-10">
            <p className="eyebrow">Cash flow clarity</p>
            <h2 className="mt-3 text-3xl font-semibold">Know where things stand.</h2>
            <p className="mt-4 leading-7 text-brand-600">
              Dashboards, alerts, and approval workflows keep your team aligned without adding
              another complicated system.
            </p>
            <ul className="mt-7 space-y-3 text-sm text-brand-700">
              {['Real-time balances', 'Automated transfers', 'Role-based approvals'].map((item) => (
                <li key={item} className="rounded-xl bg-brand-50 px-4 py-3">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[2rem] bg-brand-950 p-8 text-white sm:p-10">
            <p className="eyebrow text-gold-300">Growth support</p>
            <h2 className="mt-3 text-3xl font-semibold">Funding when opportunity arrives.</h2>
            <p className="mt-4 leading-7 text-brand-100">
              From equipment purchases to seasonal hiring, our lending team can help you move with
              confidence.
            </p>
            <Button to="/contact" variant="light" className="mt-8" showArrow>
              Discuss your plans
            </Button>
          </div>
        </div>
      </section>

      <CtaBanner
        title="Let's build something lasting."
        description="Tell us where your business is headed and we'll help you choose the right accounts and credit."
        primaryLabel="Contact business banking"
        primaryTo="/contact"
        secondaryLabel="See all loans"
        secondaryTo="/loans"
      />
    </>
  )
}

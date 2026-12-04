import { Button } from '../components/Button'
import { CtaBanner } from '../components/CtaBanner'
import { FeatureGrid } from '../components/FeatureGrid'
import { PageHero } from '../components/PageHero'
import { ProductGrid } from '../components/ProductGrid'
import { RateTable } from '../components/RateTable'
import { SectionHeading } from '../components/SectionHeading'
import { useContent } from '../context/contentStore'
import { personalFeatures } from '../data/site'
import { pageHeroes } from '../data/pageHeroes'

export function Personal() {
  const { personalProducts } = useContent()
  return (
    <>
      <PageHero
        image={pageHeroes.personal}
        eyebrow="Personal banking"
        title="Everyday banking, thoughtfully built."
        description="Accounts with clear terms, useful tools, and support that treats you like a person—not a transaction."
        crumb="Personal"
      >
        <Button to="/contact" variant="light" showArrow>
          Open an account
        </Button>
        <Button to="/about" variant="onImage">
          Why Heritage Capital
        </Button>
      </PageHero>

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="Accounts & cards"
          title="Find your everyday fit."
          description="Simple products with the features you'll actually use, backed by guidance when you need it."
        />
        <div className="mt-10">
          <ProductGrid items={personalProducts} />
        </div>
      </section>

      <section className="bg-sand-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="Digital experience"
            title="Banking that keeps up with you."
            description="The tools are modern, the controls are clear, and the people behind them are always within reach."
            align="center"
          />
          <div className="mt-10">
            <FeatureGrid items={personalFeatures} columns={4} />
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow="Current rates"
            title="See how your money can work."
            description="Rates are illustrative and may change with market conditions and qualification."
          />
          <Button to="/contact" variant="secondary" showArrow>
            Open an account
          </Button>
        </div>
        <div className="mt-10">
          <RateTable />
        </div>
        <p className="mt-5 text-xs leading-5 text-brand-500">
          APY and APR shown for illustration only. Fees, minimums, and other conditions may affect
          returns. Full disclosures are provided before opening an account.
        </p>
      </section>

      <CtaBanner
        title="Make your money feel simpler."
        description="Open an account online in minutes, or talk with a specialist who will walk you through it."
        primaryLabel="Get started"
        primaryTo="/contact"
        secondaryLabel="View business banking"
        secondaryTo="/business"
      />
    </>
  )
}

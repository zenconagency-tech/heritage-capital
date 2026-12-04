import { BadgeCheck, CheckCircle2, FileText } from 'lucide-react'
import { Button } from '../components/Button'
import { CtaBanner } from '../components/CtaBanner'
import { FeatureGrid } from '../components/FeatureGrid'
import { PageHero } from '../components/PageHero'
import { ProductGrid } from '../components/ProductGrid'
import { RateTable } from '../components/RateTable'
import { SectionHeading } from '../components/SectionHeading'
import { useContent } from '../context/contentStore'
import { responsibleLending } from '../data/site'
import type { FeatureItem } from '../data/site'
import { pageHeroes } from '../data/pageHeroes'

const applicationSteps: FeatureItem[] = [
  {
    title: 'Prequalify',
    description: 'See likely terms in minutes without affecting your credit score.',
    icon: FileText,
  },
  {
    title: 'Choose your terms',
    description: 'Compare payment options and pick the structure that fits your budget.',
    icon: BadgeCheck,
  },
  {
    title: 'Get your answer',
    description: 'Receive a clear decision and complete the final steps with a specialist.',
    icon: CheckCircle2,
  },
]

export function Loans() {
  const { loanProducts } = useContent()
  return (
    <>
      <PageHero
        image={pageHeroes.loans}
        eyebrow="Lending"
        title="Borrow with clarity. Repay with confidence."
        description="Personal, auto, and home loans with transparent terms, fair review, and a human guide at every step."
        crumb="Lending"
      >
        <Button to="/contact" variant="light" showArrow>
          Prequalify now
        </Button>
        <Button to="/personal" variant="onImage">
          Explore accounts
        </Button>
      </PageHero>

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="Loan options"
          title="Financing for the next chapter."
          description="Compare options side by side, then talk with a specialist before you commit."
        />
        <div className="mt-10">
          <ProductGrid items={loanProducts} />
        </div>
      </section>

      <section className="bg-sand-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="How it works"
            title="A simpler path from application to answer."
            description="Three clear steps, with no surprises along the way."
            align="center"
          />
          <div className="mt-10">
            <FeatureGrid items={applicationSteps} columns={3} />
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="Current rates"
          title="Example rates for planning."
          description="Your actual rate depends on credit history, term, collateral, and other factors."
        />
        <div className="mt-10">
          <RateTable />
        </div>
        <p className="mt-5 text-xs leading-5 text-brand-500">
          Rates shown are illustrative examples, not an offer of credit. All loans are subject to
          approval and full disclosure of terms.
        </p>
      </section>

      <section className="bg-brand-950 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="Responsible lending"
            title="Clarity before commitment."
            description="We build lending decisions around your ability to succeed, not just a number on a screen."
            align="center"
            light
          />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {responsibleLending.map(({ title, description, icon: Icon }) => (
              <div key={title} className="rounded-3xl border border-white/10 bg-white/5 p-7">
                <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-gold-200">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-6 text-xl font-semibold text-white">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-brand-100">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner
        title="Ready to see your options?"
        description="Prequalify in minutes and talk through the details with a lending specialist."
        primaryLabel="Prequalify"
        primaryTo="/contact"
        secondaryLabel="Read our approach"
        secondaryTo="/about"
        tone="light"
      />
    </>
  )
}

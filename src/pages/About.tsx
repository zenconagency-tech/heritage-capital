import { Button } from '../components/Button'
import { CtaBanner } from '../components/CtaBanner'
import { FeatureGrid } from '../components/FeatureGrid'
import { PageHero } from '../components/PageHero'
import { SectionHeading } from '../components/SectionHeading'
import { principles, stats } from '../data/site'
import { pageHeroes } from '../data/pageHeroes'

const milestones = [
  {
    year: '1998',
    title: 'A local idea',
    description: 'A group of community leaders set out to make banking more personal and more practical.',
  },
  {
    year: '2014',
    title: 'Digital, without losing the human touch',
    description: 'Online and mobile tools arrived with the same service standard members expected in person.',
  },
  {
    year: '2026',
    title: 'Heritage Capital today',
    description: 'A modern financial partner for individuals, families, and businesses building what lasts.',
  },
]

export function About() {
  return (
    <>
      <PageHero
        image={pageHeroes.about}
        eyebrow="About us"
        title="A bank shaped by the people it serves."
        description="Heritage Capital was built on a simple belief: financial institutions should be steady, clear, and genuinely useful to the communities they call home."
        crumb="About"
      >
        <Button to="/contact" variant="light" showArrow>
          Talk with us
        </Button>
        <Button to="/personal" variant="onImage">
          Explore accounts
        </Button>
      </PageHero>

      <section className="container-page py-20 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow">Our story</p>
            <h2 className="mt-3 text-3xl leading-tight font-semibold sm:text-4xl">
              Built for generations, not quarters.
            </h2>
            <p className="mt-5 leading-8 text-brand-700">
              We started with a straightforward question: what would banking look like if decisions
              were made for people, not quarterly reports? The answer became Heritage Capital—a
              place where competitive products and thoughtful guidance live side by side.
            </p>
            <p className="mt-4 leading-8 text-brand-700">
              That focus still guides us. Whether you're opening your first account, buying a home,
              or growing a business, you get clear options and a real person who knows your story.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {stats.map(({ value, label }) => (
              <div key={label} className="surface-card p-6">
                <p className="font-display text-3xl font-semibold text-brand-950">{value}</p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-sand-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="What we believe"
            title="The principles behind the products."
            description="These are the standards we hold ourselves to in every interaction."
            align="center"
          />
          <div className="mt-10">
            <FeatureGrid items={principles} columns={4} />
          </div>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="Our journey"
          title="A steady hand, evolving with the times."
          description="Our tools have changed. Our commitment to people hasn't."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {milestones.map(({ year, title, description }) => (
            <article key={year} className="rounded-3xl border border-brand-100 bg-white p-7">
              <p className="font-display text-3xl font-semibold text-gold-500">{year}</p>
              <h3 className="mt-4 text-lg font-semibold text-brand-950">{title}</h3>
              <p className="mt-2 text-sm leading-7 text-brand-600">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-brand-950 py-20 sm:py-24">
        <div className="container-page grid gap-10 lg:grid-cols-2 lg:items-center">
          <SectionHeading
            eyebrow="Community"
            title="Stronger communities make stronger banks."
            description="We invest time and resources in the places where our members live, work, and raise families."
            light
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ['Local', 'partnerships'],
              ['Financial', 'education'],
              ['Small business', 'support'],
              ['Volunteer', 'hours'],
            ].map(([first, second]) => (
              <div key={`${first}-${second}`} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="font-display text-xl font-semibold text-white">{first}</p>
                <p className="text-sm text-gold-200">{second}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner
        title="Come see what steady feels like."
        description="Open an account or meet with a specialist to learn how Heritage Capital can help."
        primaryLabel="Get started"
        primaryTo="/contact"
        secondaryLabel="View lending options"
        secondaryTo="/loans"
      />
    </>
  )
}

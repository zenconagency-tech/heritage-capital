import { PageHero } from './PageHero'

type LegalSection = {
  title: string
  paragraphs: string[]
}

type LegalShellProps = {
  title: string
  description: string
  updated: string
  sections: LegalSection[]
}

export function LegalShell({ title, description, updated, sections }: LegalShellProps) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} description={description} crumb={title} />
      <section className="container-page py-16 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <p className="text-sm font-medium text-brand-500">Last updated {updated}</p>
          <div className="mt-10 space-y-12">
            {sections.map(({ title: heading, paragraphs }) => (
              <section key={heading}>
                <h2 className="text-2xl font-semibold text-brand-950">{heading}</h2>
                <div className="mt-4 space-y-4 text-base leading-8 text-brand-700">
                  {paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <div className="mt-12 rounded-3xl bg-brand-50 p-6 text-sm leading-7 text-brand-700">
            This site represents an illustrative demo brand. Contact details, rates, and product
            terms are examples and should be replaced with verified information before publication.
          </div>
        </div>
      </section>
    </>
  )
}

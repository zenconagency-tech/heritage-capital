import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

type PageHeroProps = {
  eyebrow: string
  title: string
  description: string
  crumb: string
  children?: ReactNode
}

export function PageHero({ eyebrow, title, description, crumb, children }: PageHeroProps) {
  return (
    <section className="soft-grid relative overflow-hidden border-b border-brand-100 bg-sand-50">
      <div className="absolute -top-32 -right-32 size-96 rounded-full bg-gold-100/70 blur-3xl" aria-hidden="true" />
      <div className="container-page relative py-16 sm:py-20 lg:py-24">
        <nav className="flex items-center gap-2 text-xs font-medium text-brand-600" aria-label="Breadcrumb">
          <Link to="/" className="transition-colors hover:text-brand-950">
            Home
          </Link>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <span className="text-brand-900">{crumb}</span>
        </nav>
        <div className="mt-8 max-w-3xl">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 text-4xl leading-[1.05] font-semibold text-brand-950 sm:text-5xl lg:text-6xl">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-brand-700">{description}</p>
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
      </div>
    </section>
  )
}

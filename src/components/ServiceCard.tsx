import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ServiceItem } from '../data/site'

export function ServiceCard({ title, description, icon: Icon, to, cta }: ServiceItem) {
  return (
    <Link
      to={to}
      className="surface-card group flex h-full flex-col p-7 transition-all hover:-translate-y-1 hover:border-brand-300 hover:shadow-soft"
    >
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-950 group-hover:text-gold-200">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h3 className="mt-6 text-xl font-semibold text-brand-950">{title}</h3>
      <p className="mt-3 flex-1 text-sm leading-7 text-brand-600">{description}</p>
      <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
        {cta}
        <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
      </span>
    </Link>
  )
}

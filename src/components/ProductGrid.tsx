import { ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ProductItem } from '../data/site'

export function ProductGrid({ items }: { items: ProductItem[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {items.map(({ title, description, icon: Icon, details, to }) => (
        <article key={title} className="surface-card flex h-full flex-col p-7">
          <span className="grid size-12 place-items-center rounded-2xl bg-gold-50 text-brand-700">
            <Icon className="size-6" aria-hidden="true" />
          </span>
          <h3 className="mt-6 text-xl font-semibold text-brand-950">{title}</h3>
          <p className="mt-3 text-sm leading-7 text-brand-600">{description}</p>
          <ul className="mt-6 space-y-3 text-sm text-brand-700">
            {details.map((detail) => (
              <li key={detail} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" />
                <span>{detail}</span>
              </li>
            ))}
          </ul>
          <Link
            to={to}
            className="mt-7 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-950"
          >
            Get started <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </article>
      ))}
    </div>
  )
}

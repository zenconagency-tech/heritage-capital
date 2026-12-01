import { ArrowUpRight } from 'lucide-react'
import type { RateItem } from '../data/site'

export function RateCard({ rate, label, product, type, note, featured = false }: RateItem) {
  return (
    <article
      className={`relative flex h-full flex-col justify-between rounded-3xl border p-6 transition-transform hover:-translate-y-1 ${
        featured
          ? 'border-brand-900 bg-brand-950 text-white shadow-soft'
          : 'border-brand-100 bg-white shadow-card'
      }`}
    >
      {featured && (
        <span className="absolute top-5 right-5 rounded-full bg-gold-300 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-950">
          Featured
        </span>
      )}
      <div>
        <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${featured ? 'text-gold-300' : 'text-brand-500'}`}>
          {type}
        </p>
        <p className="mt-6 flex items-baseline gap-2">
          <span className="font-display text-5xl font-semibold tracking-tight">{rate}</span>
          <span className={`text-sm font-semibold ${featured ? 'text-brand-100' : 'text-brand-600'}`}>
            {label}
          </span>
        </p>
      </div>
      <div className="mt-8">
        <h3 className="text-base font-semibold">{product}</h3>
        <p className={`mt-2 text-sm ${featured ? 'text-brand-200' : 'text-brand-600'}`}>{note}</p>
        <span
          className={`mt-5 inline-flex items-center gap-1 text-sm font-semibold ${
            featured ? 'text-gold-200' : 'text-brand-700'
          }`}
        >
          Learn more <ArrowUpRight className="size-4" aria-hidden="true" />
        </span>
      </div>
    </article>
  )
}

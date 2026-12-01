import { stats } from '../data/site'

export function StatsStrip() {
  return (
    <section className="border-y border-brand-100 bg-white">
      <div className="container-page grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-brand-100 bg-brand-100 lg:grid-cols-4">
        {stats.map(({ value, label }) => (
          <div key={label} className="bg-white px-6 py-8 text-center sm:px-8">
            <p className="font-display text-3xl font-semibold text-brand-950 sm:text-4xl">{value}</p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-500">
              {label}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}

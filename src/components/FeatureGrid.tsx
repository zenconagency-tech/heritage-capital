import type { FeatureItem } from '../data/site'

type FeatureGridProps = {
  items: FeatureItem[]
  columns?: 2 | 3 | 4
  tone?: 'plain' | 'soft'
}

const columnsClass = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
}

export function FeatureGrid({ items, columns = 3, tone = 'plain' }: FeatureGridProps) {
  return (
    <div className={`grid gap-6 ${columnsClass[columns]}`}>
      {items.map(({ title, description, icon: Icon }) => (
        <div
          key={title}
          className={`rounded-3xl border p-6 ${
            tone === 'soft' ? 'border-transparent bg-brand-50' : 'border-brand-100 bg-white'
          }`}
        >
          <span className="grid size-11 place-items-center rounded-xl bg-white text-brand-700 shadow-card">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-5 text-lg font-semibold text-brand-950">{title}</h3>
          <p className="mt-2 text-sm leading-7 text-brand-600">{description}</p>
        </div>
      ))}
    </div>
  )
}

import { ChevronDown } from 'lucide-react'
import type { FaqItem } from '../data/site'

export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="grid gap-4">
      {items.map(({ question, answer }) => (
        <details key={question} className="surface-card group px-6 py-5">
          <summary className="flex cursor-pointer list-[none] items-center justify-between gap-4 text-base font-semibold text-brand-950 [&::-webkit-details-marker]:hidden">
            {question}
            <ChevronDown
              className="size-5 shrink-0 text-brand-500 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <p className="mt-4 text-sm leading-7 text-brand-600">{answer}</p>
        </details>
      ))}
    </div>
  )
}

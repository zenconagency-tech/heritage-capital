import type { ReactNode } from 'react'

type SectionHeadingProps = {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  align?: 'left' | 'center'
  light?: boolean
  id?: string
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  light = false,
  id,
}: SectionHeadingProps) {
  return (
    <div
      id={id}
      className={`${align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}`}
    >
      {eyebrow && (
        <p className={`eyebrow ${light ? 'text-gold-300' : ''}`}>{eyebrow}</p>
      )}
      <h2
        className={`mt-3 text-3xl leading-tight font-semibold sm:text-4xl lg:text-[2.6rem] ${
          light ? 'text-white' : 'text-brand-950'
        }`}
      >
        {title}
      </h2>
      {description && (
        <p className={`mt-4 text-base leading-7 ${light ? 'text-brand-100' : 'text-brand-700'}`}>
          {description}
        </p>
      )}
    </div>
  )
}

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

type HeroImage = {
  srcBase: string
  width: number
  height: number
  maxWidth?: number
  priority?: boolean
  objectPosition?: string
}

type PageHeroProps = {
  eyebrow: string
  title: string
  description: string
  crumb: string
  children?: ReactNode
  image?: HeroImage
}

const widths = [640, 960, 1280, 1600, 1920, 2560]

function srcSet(base: string, ext: 'avif' | 'webp', maxWidth = 2560) {
  return widths
    .filter((w) => w <= maxWidth)
    .map((w) => `/images/heroes/${base}-${w}.${ext} ${w}w`)
    .join(', ')
}

export function PageHero({ eyebrow, title, description, crumb, children, image }: PageHeroProps) {
  if (image) {
    const pos = image.objectPosition ?? 'object-center'
    return (
      <section className="relative overflow-hidden bg-brand-950">
        <picture className="absolute inset-0 block" aria-hidden="true">
          <source type="image/avif" srcSet={srcSet(image.srcBase, 'avif', image.maxWidth)} sizes="100vw" />
          <source type="image/webp" srcSet={srcSet(image.srcBase, 'webp', image.maxWidth)} sizes="100vw" />
          <img
            src={`/images/heroes/${image.srcBase}-1600.webp`}
            alt=""
            width={image.width}
            height={image.height}
            fetchPriority={image.priority ? 'high' : 'auto'}
            loading={image.priority ? 'eager' : 'lazy'}
            decoding={image.priority ? 'sync' : 'async'}
            className={`h-full w-full object-cover ${pos}`}
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/92 via-brand-950/72 to-brand-950/35" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950/70 via-brand-950/10 to-brand-950/30" aria-hidden="true" />
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />

        <div className="container-page relative py-16 sm:py-24 lg:py-28">
          <nav className="flex items-center gap-2 text-xs font-medium text-brand-100/70" aria-label="Breadcrumb">
            <Link to="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight className="size-3.5" aria-hidden="true" />
            <span className="text-white">{crumb}</span>
          </nav>
          <div className="mt-8 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-300">{eyebrow}</p>
            <h1 className="mt-4 font-display text-4xl leading-[1.04] font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {title}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-brand-100/80 sm:text-lg sm:leading-8">{description}</p>
            {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-sand-50/10 to-transparent" aria-hidden="true" />
      </section>
    )
  }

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

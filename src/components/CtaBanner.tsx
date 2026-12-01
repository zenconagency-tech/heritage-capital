import { Button } from './Button'

type CtaBannerProps = {
  title: string
  description: string
  primaryLabel: string
  primaryTo: string
  secondaryLabel?: string
  secondaryTo?: string
  tone?: 'dark' | 'light'
}

export function CtaBanner({
  title,
  description,
  primaryLabel,
  primaryTo,
  secondaryLabel,
  secondaryTo,
  tone = 'dark',
}: CtaBannerProps) {
  const dark = tone === 'dark'

  return (
    <section className={dark ? 'bg-brand-950 text-white' : 'bg-gold-50 text-brand-950'}>
      <div className="container-page py-16 sm:py-20">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl leading-tight font-semibold sm:text-4xl">{title}</h2>
            <p className={`mt-4 text-base leading-7 ${dark ? 'text-brand-100' : 'text-brand-700'}`}>
              {description}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button to={primaryTo} variant={dark ? 'light' : 'primary'} size="lg" showArrow>
              {primaryLabel}
            </Button>
            {secondaryLabel && secondaryTo && (
              <Button
                to={secondaryTo}
                variant={dark ? 'ghost' : 'secondary'}
                size="lg"
                className={dark ? 'text-white hover:bg-white/10' : ''}
              >
                {secondaryLabel}
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

import { Link } from 'react-router-dom'

type LogoProps = {
  light?: boolean
  compact?: boolean
  onClick?: () => void
}

export function Logo({ light = false, compact = false, onClick }: LogoProps) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className="group inline-flex items-center gap-3"
      aria-label="Heritage Capital home"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-950 shadow-card">
        <svg viewBox="0 0 64 64" className="size-7" aria-hidden="true">
          <path d="M32 9 14 16v13c0 11.5 7.8 21.3 18 24 10.2-2.7 18-12.5 18-24V16L32 9Z" fill="#cfaa52" />
          <path
            d="M22 44V26h20v18M19 26h26M27 26v18M37 26v18"
            fill="none"
            stroke="#0a1b28"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
        </svg>
      </span>
      <span className="flex flex-col">
        <span
          className={`font-display text-lg leading-none font-semibold tracking-tight ${
            light ? 'text-white' : 'text-brand-950'
          }`}
        >
          Heritage Capital
        </span>
        {!compact && (
          <span
            className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.24em] ${
              light ? 'text-gold-200' : 'text-brand-500'
            }`}
          >
            Banking for generations
          </span>
        )}
      </span>
    </Link>
  )
}

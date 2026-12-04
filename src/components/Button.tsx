import type { ReactNode } from 'react'
import type { LinkProps } from 'react-router-dom'
import { Link } from 'react-router-dom'

type Variant = 'primary' | 'secondary' | 'ghost' | 'light' | 'onImage'

type ButtonProps = LinkProps & {
  children: ReactNode
  variant?: Variant
  size?: 'sm' | 'md' | 'lg'
  showArrow?: boolean
  className?: string
}

const variants: Record<Variant, string> = {
  primary: 'bg-brand-950 text-white hover:bg-brand-800 shadow-card',
  secondary: 'border border-brand-300 bg-white text-brand-950 hover:border-brand-600 hover:bg-brand-50',
  ghost: 'text-brand-800 hover:bg-brand-50',
  light: 'bg-gold-300 text-brand-950 hover:bg-gold-200 shadow-card',
  onImage: 'border border-white/25 bg-white/10 text-white backdrop-blur hover:border-white/40 hover:bg-white/20',
}

const sizes = {
  sm: 'px-4 py-2.5 text-sm',
  md: 'px-5 py-3 text-sm',
  lg: 'px-6 py-3.5 text-base',
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  showArrow = false,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <Link
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
      {showArrow && <span aria-hidden="true">→</span>}
    </Link>
  )
}

import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, CheckCircle2, Loader2, Wallet, X } from 'lucide-react'
import { cn } from './utils'

export function Sparkline({
  data,
  stroke = '#2b5d7c',
  fill = 'rgba(43,93,124,0.14)',
  className = '',
}: {
  data: number[]
  stroke?: string
  fill?: string
  className?: string
}) {
  const width = 120
  const height = 38
  const pad = 3
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const points = data.map((value, index) => {
    const x = pad + (index / Math.max(1, data.length - 1)) * (width - pad * 2)
    const y = height - pad - ((value - min) / range) * (height - pad * 2)
    return [x, y] as const
  })
  const line = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const area = `${line} L${(width - pad).toFixed(1)} ${height - pad} L${pad} ${height - pad} Z`

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} preserveAspectRatio="none" aria-hidden="true">
      <path d={area} fill={fill} />
      <path d={line} fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export type DonutSegment = { label: string; value: number; color: string }

export function Donut({
  segments,
  size = 176,
  thickness = 20,
  children,
}: {
  segments: DonutSegment[]
  size?: number
  thickness?: number
  children?: ReactNode
}) {
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius
  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1
  const segmentLengths = segments.map((segment) => (segment.value / total) * circumference)
  const segmentOffsets = segmentLengths.map((_, index) =>
    segmentLengths.slice(0, index).reduce((sum, length) => sum + length, 0),
  )

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={thickness}
          className="stroke-brand-50 dark:stroke-white/10"
        />
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {segments.map((segment, index) => {
            const length = segmentLengths[index]
            const dash = `${Math.max(0, length - 3)} ${circumference - Math.max(0, length - 3)}`
            return (
              <circle
                key={index}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={thickness}
                strokeDasharray={dash}
                strokeDashoffset={-segmentOffsets[index]}
                strokeLinecap="round"
              />
            )
          })}
        </g>
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}

export function Modal({
  open,
  onClose,
  children,
  className = '',
  label,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  className?: string
  label?: string
}) {
  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-brand-950/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn(
          'relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-brand-100 bg-white shadow-2xl animate-pop no-scrollbar sm:max-w-lg sm:rounded-3xl dark:border-white/10 dark:bg-[#0f1729]',
          className,
        )}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function ZelleMark({ className = '' }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-grid place-items-center rounded-full bg-[#6D1ED4] font-extrabold leading-none text-white',
        className,
      )}
    >
      <span aria-hidden="true">Z</span>
    </span>
  )
}

export function ProgressBar({ value, tone = 'brand' }: { value: number; tone?: 'brand' | 'gold' | 'emerald' }) {
  const clamped = Math.max(0, Math.min(100, value))
  const color =
    tone === 'emerald'
      ? 'bg-emerald-500'
      : tone === 'gold'
        ? 'bg-gradient-to-r from-gold-300 to-gold-500'
        : 'bg-gradient-to-r from-brand-500 to-brand-700'
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-brand-50 dark:bg-white/10">
      <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${clamped}%` }} />
    </div>
  )
}

export type ModalField = {
  name: string
  label: string
  type?: 'text' | 'email' | 'tel' | 'number' | 'textarea' | 'select'
  placeholder?: string
  options?: { value: string; label: string }[]
  prefix?: string
  hint?: string
  autoComplete?: string
}

export type FormModalProps = {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  accent?: 'brand' | 'gold' | 'emerald' | 'zelle'
  icon?: ReactNode
  // Optional back action for multi-step flows. When provided, an arrow is
  // rendered in the header so the member can return to the previous step.
  onBack?: () => void
  // A function lets a modal show different fields based on current values
  // (e.g. routing number for domestic vs SWIFT for international transfers).
  fields: ModalField[] | ((values: Record<string, string>) => ModalField[])
  initialValues: Record<string, string>
  submitLabel: string
  validate: (values: Record<string, string>) => Record<string, string>
  onSubmit: (values: Record<string, string>) => void
  successTitle: string
  successBody: (values: Record<string, string>) => string
  successMeta?: (values: Record<string, string>) => { label: string; value: string }[]
}

const accentStyles: Record<NonNullable<FormModalProps['accent']>, string> = {
  brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200',
  gold: 'bg-gold-100 text-gold-700 dark:bg-gold-400/15 dark:text-gold-200',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-200',
  zelle: 'bg-[#6D1ED4]/10 text-[#6D1ED4] dark:bg-[#6D1ED4]/25 dark:text-white',
}

export function FormModal(props: FormModalProps) {
  return <FormModalContent key={props.open ? 'open' : 'closed'} {...props} />
}

function FormModalContent({
  open,
  onClose,
  title,
  subtitle,
  accent = 'brand',
  icon,
  onBack,
  fields,
  initialValues,
  submitLabel,
  validate,
  onSubmit,
  successTitle,
  successBody,
  successMeta,
}: FormModalProps) {
  const [values, setValues] = useState<Record<string, string>>(initialValues)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [phase, setPhase] = useState<'form' | 'processing' | 'success'>('form')
  const timer = useRef<number | null>(null)
  const visibleFields = typeof fields === 'function' ? fields(values) : fields

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [])

  function update(name: string, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => {
      if (!current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setPhase('processing')
    onSubmit(values)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPhase('success'), 700)
  }

  return (
    <Modal open={open} onClose={onClose} label={title}>
      {phase === 'success' ? (
        <div className="p-8 text-center sm:p-10">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="size-8" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-semibold text-brand-950 dark:text-white">{successTitle}</h2>
          <p className="mt-2 text-sm leading-6 text-brand-500 dark:text-brand-400">{successBody(values)}</p>
          {successMeta && (
            <dl className="mt-6 space-y-2 rounded-2xl border border-brand-100 p-4 text-left text-sm dark:border-white/10">
              {successMeta(values).map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4">
                  <dt className="text-brand-500 dark:text-brand-400">{row.label}</dt>
                  <dd className="font-semibold text-brand-950 dark:text-white">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <button
            type="button"
            onClick={onClose}
            className="mt-7 inline-flex w-full items-center justify-center rounded-xl bg-brand-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 dark:bg-white dark:text-brand-950 dark:hover:bg-brand-100"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="flex items-start justify-between gap-4 border-b border-brand-100/70 p-6 dark:border-white/10">
            <div className="flex min-w-0 items-start gap-3">
              {onBack && phase === 'form' && (
                <button
                  type="button"
                  onClick={onBack}
                  className="mt-1 grid size-8 shrink-0 place-items-center rounded-lg border border-brand-100 text-brand-500 transition hover:bg-brand-50 hover:text-brand-800 dark:border-white/10 dark:text-brand-300 dark:hover:bg-white/10 dark:hover:text-white"
                  aria-label="Back to transfer methods"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </button>
              )}
              <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl', accentStyles[accent])}>
                {icon ?? <Wallet className="size-5" aria-hidden="true" />}
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold text-brand-950 dark:text-white">{title}</h2>
                {subtitle && <p className="mt-0.5 text-sm text-brand-500 dark:text-brand-400">{subtitle}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid size-9 place-items-center rounded-lg text-brand-400 transition hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Close dialog"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-4 p-6">
            {visibleFields.map((field) => (
              <label key={field.name} className="block">
                <span className="text-sm font-semibold text-brand-700 dark:text-slate-200">{field.label}</span>
                {field.type === 'select' ? (
                  <select
                    value={values[field.name] ?? ''}
                    onChange={(event) => update(field.name, event.target.value)}
                    className="mt-2 w-full rounded-xl border border-brand-100 bg-white px-4 py-3 text-sm text-brand-950 outline-none transition focus:border-gold-400 focus:ring-2 focus:ring-gold-200 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-gold-400 dark:focus:ring-gold-400/20"
                  >
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea
                    value={values[field.name] ?? ''}
                    onChange={(event) => update(field.name, event.target.value)}
                    placeholder={field.placeholder}
                    rows={3}
                    className="mt-2 w-full resize-none rounded-xl border border-brand-100 bg-white px-4 py-3 text-sm text-brand-950 outline-none transition placeholder:text-brand-400 focus:border-gold-400 focus:ring-2 focus:ring-gold-200 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-brand-500 dark:focus:border-gold-400 dark:focus:ring-gold-400/20"
                  />
                ) : (
                  <div className="relative mt-2">
                    {field.prefix && (
                      <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm font-semibold text-brand-400">
                        {field.prefix}
                      </span>
                    )}
                    <input
                      type={field.type ?? 'text'}
                      inputMode={field.type === 'number' ? 'decimal' : undefined}
                      value={values[field.name] ?? ''}
                      onChange={(event) => update(field.name, event.target.value)}
                      placeholder={field.placeholder}
                      autoComplete={field.autoComplete}
                      className={cn(
                        'w-full rounded-xl border bg-white px-4 py-3 text-sm text-brand-950 outline-none transition placeholder:text-brand-400 focus:border-gold-400 focus:ring-2 focus:ring-gold-200 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-brand-500 dark:focus:border-gold-400 dark:focus:ring-gold-400/20',
                        field.prefix ? 'pl-9' : '',
                        errors[field.name]
                          ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-200 dark:focus:ring-rose-500/30'
                          : 'border-brand-100',
                      )}
                    />
                  </div>
                )}
                {field.hint && !errors[field.name] && (
                  <span className="mt-1 block text-xs text-brand-400 dark:text-brand-500">{field.hint}</span>
                )}
                {errors[field.name] && (
                  <span className="mt-1 block text-xs font-medium text-rose-500">{errors[field.name]}</span>
                )}
              </label>
            ))}

            <button
              type="submit"
              disabled={phase === 'processing'}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-950 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-white dark:text-brand-950 dark:hover:bg-brand-100"
            >
              {phase === 'processing' && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {phase === 'processing' ? 'Processing…' : submitLabel}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

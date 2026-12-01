import { X } from 'lucide-react'
import type { ReactNode } from 'react'

export function AdminButton({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
}: {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  disabled?: boolean
}) {
  const styles = {
    primary: 'bg-brand-950 text-white hover:bg-brand-800',
    secondary: 'border border-brand-300 bg-white text-brand-950 hover:bg-brand-50',
    danger: 'bg-red-600 text-white hover:bg-red-500',
    ghost: 'text-brand-700 hover:bg-brand-50',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]}`}
    >
      {children}
    </button>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-brand-800">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-brand-500">{hint}</p>}
    </div>
  )
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-brand-950/50 p-4 sm:p-8">
      <div className="mt-8 w-full max-w-xl rounded-3xl bg-white p-6 shadow-soft sm:p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-brand-950">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-full text-brand-500 hover:bg-brand-50"
            aria-label="Close"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

export function StatusNote({ tone, children }: { tone: 'error' | 'success' | 'info'; children: ReactNode }) {
  const styles = {
    error: 'bg-red-50 text-red-700',
    success: 'bg-brand-50 text-brand-700',
    info: 'bg-gold-50 text-brand-700',
  }
  return <p className={`rounded-2xl px-4 py-3 text-sm font-medium ${styles[tone]}`}>{children}</p>
}

export function SectionCard({ children }: { children: ReactNode }) {
  return <div className="surface-card overflow-hidden">{children}</div>
}

export function Th({ children }: { children?: ReactNode }) {
  return (
    <th scope="col" className="px-6 py-4 text-left">
      {children}
    </th>
  )
}

import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CircleDollarSign,
  Clock3,
  CreditCard,
  Fingerprint,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Leaf,
  LockKeyhole,
  PiggyBank,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type IconOption = { key: string; label: string }

// Catalog of icons an admin can assign to services and products.
export const iconOptions: IconOption[] = [
  { key: 'PiggyBank', label: 'Piggy bank' },
  { key: 'CreditCard', label: 'Credit card' },
  { key: 'Landmark', label: 'Landmark' },
  { key: 'BriefcaseBusiness', label: 'Briefcase' },
  { key: 'TrendingUp', label: 'Trending up' },
  { key: 'HeartHandshake', label: 'Heart handshake' },
  { key: 'Building2', label: 'Building' },
  { key: 'CircleDollarSign', label: 'Dollar sign' },
  { key: 'BadgeCheck', label: 'Badge check' },
  { key: 'Leaf', label: 'Leaf' },
  { key: 'GraduationCap', label: 'Graduation cap' },
  { key: 'Sparkles', label: 'Sparkles' },
  { key: 'LockKeyhole', label: 'Lock' },
  { key: 'ShieldCheck', label: 'Shield' },
  { key: 'Smartphone', label: 'Smartphone' },
  { key: 'Clock3', label: 'Clock' },
  { key: 'Users', label: 'Users' },
  { key: 'Fingerprint', label: 'Fingerprint' },
]

const registry: Record<string, LucideIcon> = {
  PiggyBank,
  CreditCard,
  Landmark,
  BriefcaseBusiness,
  TrendingUp,
  HeartHandshake,
  Building2,
  CircleDollarSign,
  BadgeCheck,
  Leaf,
  GraduationCap,
  Sparkles,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
  Clock3,
  Users,
  Fingerprint,
}

const fallbackIcon = CircleDollarSign

export function resolveIcon(key?: string | null): LucideIcon {
  if (!key) return fallbackIcon
  return registry[key] ?? fallbackIcon
}

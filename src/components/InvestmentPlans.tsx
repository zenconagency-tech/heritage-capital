import { useEffect, useState } from 'react'
import { ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchInvestmentPlans } from '../services/contentApi'
import type { InvestmentPlan } from '../services/contentApi'

const fallbackPlans: InvestmentPlan[] = [
  { id: 'starter', name: 'Starter', minAmount: 500, maxAmount: 1999, dailyRoi: 1.2, durationDays: 30, features: ['Basic support', 'Weekly reports'] },
  { id: 'silver', name: 'Silver', minAmount: 2000, maxAmount: 4999, dailyRoi: 1.8, durationDays: 60, features: ['Priority support', 'Daily reports', 'Auto-compounding'] },
  { id: 'gold', name: 'Gold', minAmount: 5000, maxAmount: 9999, dailyRoi: 2.5, durationDays: 90, features: ['Dedicated manager', 'Daily reports', 'Auto-compounding', 'Referral bonus'] },
  { id: 'platinum', name: 'Platinum', minAmount: 10000, maxAmount: 20000, dailyRoi: 3.5, durationDays: 180, features: ['VIP manager', 'Real-time reports', 'Auto-compounding', 'Priority withdrawals', 'Referral bonus'] },
  { id: 'diamond', name: 'Diamond', minAmount: 20001, maxAmount: null, dailyRoi: 5.0, durationDays: 365, features: ['VIP manager', 'Real-time reports', 'Auto-compounding', 'Priority withdrawals', 'Referral bonus', 'Exclusive signals'] },
]

function amountRange(plan: InvestmentPlan) {
  if (plan.maxAmount === null) return `$${plan.minAmount.toLocaleString()}+`
  return `$${plan.minAmount.toLocaleString()} – $${plan.maxAmount.toLocaleString()}`
}

export function InvestmentPlans() {
  const [plans, setPlans] = useState<InvestmentPlan[]>(fallbackPlans)

  useEffect(() => {
    let active = true
    fetchInvestmentPlans().then((next) => {
      if (!active) return
      if (next.length > 0) setPlans(next)
    })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {plans.map((plan) => (
        <article
          key={plan.id}
          className="surface-card flex h-full flex-col p-6 transition-transform hover:-translate-y-1"
        >
          <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-500">
            {plan.name}
          </h3>
          <p className="mt-4 flex items-baseline gap-1">
            <span className="font-display text-4xl font-semibold text-brand-950">{plan.dailyRoi}%</span>
            <span className="text-xs font-semibold text-brand-500">daily ROI</span>
          </p>
          <p className="mt-1 text-xs text-brand-500">{plan.durationDays} days</p>
          <p className="mt-4 text-sm font-semibold text-brand-800">{amountRange(plan)}</p>
          <ul className="mt-5 flex-1 space-y-2 border-t border-brand-100 pt-4 text-sm text-brand-700">
            {plan.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
          <Link
            to="/register?type=investment"
            className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-950"
          >
            Open investment account <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </article>
      ))}
    </div>
  )
}

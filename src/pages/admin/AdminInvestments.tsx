import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import type { InvestmentRecord, MemberRecord } from '../../services/adminApi'
import {
  createInvestment,
  deleteInvestment,
  listInvestments,
  listMembers,
  updateInvestment,
} from '../../services/adminApi'
import { AdminButton, Field, Modal, StatusNote, Th } from './AdminUi'

type InvestmentForm = {
  id: string
  memberEmail: string
  symbol: string
  name: string
  units: string
  valueUsd: string
}

const emptyForm = (memberEmail = ''): InvestmentForm => ({
  id: '',
  memberEmail,
  symbol: '',
  name: '',
  units: '',
  valueUsd: '',
})

function formatUsd(value: number) {
  return `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
}

export function AdminInvestments() {
  const [investments, setInvestments] = useState<InvestmentRecord[]>([])
  const [members, setMembers] = useState<MemberRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<InvestmentForm | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const [invResult, memResult] = await Promise.all([listInvestments(), listMembers()])
    setInvestments(invResult.data ?? [])
    setMembers(memResult.data ?? [])
    setError(invResult.error?.message ?? memResult.error?.message ?? null)
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([listInvestments(), listMembers()]).then(([invResult, memResult]) => {
      if (!active) return
      setInvestments(invResult.data ?? [])
      setMembers(memResult.data ?? [])
      setError(invResult.error?.message ?? memResult.error?.message ?? null)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  function openEditor(investment?: InvestmentRecord) {
    if (investment) {
      setForm({
        id: investment.id,
        memberEmail: investment.memberEmail,
        symbol: investment.symbol,
        name: investment.name,
        units: String(investment.units),
        valueUsd: String(investment.valueUsd),
      })
    } else {
      setForm(emptyForm(members[0]?.email ?? ''))
    }
  }

  async function save() {
    if (!form) return
    if (!form.memberEmail.trim() || !form.symbol.trim()) {
      setError('Member email and symbol are required.')
      return
    }
    setSaving(true)
    const payload = {
      memberEmail: form.memberEmail.trim(),
      symbol: form.symbol.trim(),
      name: form.name.trim(),
      units: Number(form.units) || 0,
      valueUsd: Number(form.valueUsd) || 0,
    }
    const result = form.id
      ? await updateInvestment(form.id, payload)
      : await createInvestment(payload)
    setSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    setForm(null)
    await load()
  }

  async function remove(investment: InvestmentRecord) {
    if (!window.confirm(`Delete ${investment.symbol} (${investment.name})?`)) return
    await deleteInvestment(investment.id)
    await load()
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Wallets</p>
          <h1 className="mt-2 text-3xl font-semibold text-brand-950">Crypto wallets</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-brand-600">
            Add, edit, or remove the crypto assets attached to each member wallet. Values update the
            member dashboard immediately.
          </p>
        </div>
        <AdminButton onClick={() => openEditor()}>
          <Plus className="size-4" aria-hidden="true" />
          Add crypto asset
        </AdminButton>
      </div>

      {error && (
        <div className="mt-6">
          <StatusNote tone="error">{error}</StatusNote>
        </div>
      )}

      <div className="surface-card mt-6 overflow-hidden">
        {loading ? (
          <p className="px-6 py-8 text-sm font-semibold text-brand-600">Loading…</p>
        ) : (
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
              <tr>
                <Th>Member</Th>
                <Th>Asset</Th>
                <Th>Name</Th>
                <Th>Units</Th>
                <Th>Value</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {investments.map((investment) => (
                <tr key={investment.id}>
                  <td className="px-6 py-4 font-semibold text-brand-950">{investment.memberEmail}</td>
                  <td className="px-6 py-4 text-brand-700">{investment.symbol}</td>
                  <td className="px-6 py-4 text-brand-700">{investment.name || '—'}</td>
                  <td className="px-6 py-4 text-brand-700">{investment.units}</td>
                  <td className="px-6 py-4 text-brand-700">{formatUsd(investment.valueUsd)}</td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <AdminButton variant="ghost" onClick={() => openEditor(investment)}>
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit
                      </AdminButton>
                      <AdminButton variant="ghost" onClick={() => void remove(investment)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                        Delete
                      </AdminButton>
                    </div>
                  </td>
                </tr>
              ))}
              {investments.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-brand-500">
                    No crypto assets yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={form !== null} title={form?.id ? 'Edit crypto asset' : 'Add crypto asset'} onClose={() => setForm(null)}>
        {form && (
          <div className="grid gap-5">
            <Field label="Member email">
              <input
                className="input-field"
                type="email"
                list="member-emails"
                value={form.memberEmail}
                onChange={(e) => setForm({ ...form, memberEmail: e.target.value })}
              />
              <datalist id="member-emails">
                {members.map((member) => (
                  <option key={member.id} value={member.email} />
                ))}
              </datalist>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Asset symbol">
                <input
                  className="input-field"
                  list="crypto-symbols"
                  value={form.symbol}
                  placeholder="BTC"
                  onChange={(e) => setForm({ ...form, symbol: e.target.value.toUpperCase() })}
                />
                <datalist id="crypto-symbols">
                  {['BTC', 'ETH', 'SOL', 'USDT', 'USDC', 'XRP', 'ADA', 'DOGE', 'BNB', 'LTC', 'LINK', 'DOT', 'AVAX', 'MATIC'].map((symbol) => (
                    <option key={symbol} value={symbol} />
                  ))}
                </datalist>
              </Field>
              <Field label="Name">
                <input
                  className="input-field"
                  value={form.name}
                  placeholder="Bitcoin"
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Units">
                <input
                  className="input-field"
                  type="number"
                  step="any"
                  min="0"
                  value={form.units}
                  onChange={(e) => setForm({ ...form, units: e.target.value })}
                />
              </Field>
              <Field label="Value (USD)">
                <input
                  className="input-field"
                  type="number"
                  step="any"
                  min="0"
                  value={form.valueUsd}
                  onChange={(e) => setForm({ ...form, valueUsd: e.target.value })}
                />
              </Field>
            </div>
            <AdminButton onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save crypto asset'}
            </AdminButton>
          </div>
        )}
      </Modal>
    </div>
  )
}

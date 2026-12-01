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
  costBasisUsd: string
}

const emptyForm = (memberEmail = ''): InvestmentForm => ({
  id: '',
  memberEmail,
  symbol: '',
  name: '',
  units: '',
  costBasisUsd: '',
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
        costBasisUsd: String(investment.costBasisUsd),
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
      costBasisUsd: Number(form.costBasisUsd) || 0,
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
          <p className="eyebrow">Invest</p>
          <h1 className="mt-2 text-3xl font-semibold text-brand-950">Member investments</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-brand-600">
            Add, edit, or remove the holdings attached to each member account.
          </p>
        </div>
        <AdminButton onClick={() => openEditor()}>
          <Plus className="size-4" aria-hidden="true" />
          Add investment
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
                <Th>Symbol</Th>
                <Th>Name</Th>
                <Th>Units</Th>
                <Th>Cost basis</Th>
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
                  <td className="px-6 py-4 text-brand-700">{formatUsd(investment.costBasisUsd)}</td>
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
                    No investments yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={form !== null} title={form?.id ? 'Edit investment' : 'Add investment'} onClose={() => setForm(null)}>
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
              <Field label="Symbol">
                <input
                  className="input-field"
                  value={form.symbol}
                  placeholder="AAPL"
                  onChange={(e) => setForm({ ...form, symbol: e.target.value })}
                />
              </Field>
              <Field label="Name">
                <input
                  className="input-field"
                  value={form.name}
                  placeholder="Apple Inc."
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
              <Field label="Cost basis (USD)">
                <input
                  className="input-field"
                  type="number"
                  step="any"
                  min="0"
                  value={form.costBasisUsd}
                  onChange={(e) => setForm({ ...form, costBasisUsd: e.target.value })}
                />
              </Field>
            </div>
            <AdminButton onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save investment'}
            </AdminButton>
          </div>
        )}
      </Modal>
    </div>
  )
}

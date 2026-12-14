import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import type { RateRecord, RateRowRecord } from '../../services/contentApi'
import {
  createRate,
  createRateRow,
  deleteRate,
  deleteRateRow,
  listRates,
  listRateRows,
  updateRate,
  updateRateRow,
} from '../../services/adminApi'
import { useContent } from '../../context/contentStore'
import { AdminButton, Field, Modal, StatusNote, Th } from './AdminUi'

const emptyRate = { rate: '', label: 'APY*', product: '', type: '', note: '', featured: false, sortOrder: 0 }
const emptyRow = { product: '', rate: '', term: '', type: '', sortOrder: 0 }

export function AdminRates() {
  const { refresh } = useContent()
  const [rates, setRates] = useState<RateRecord[]>([])
  const [rows, setRows] = useState<RateRowRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [rateForm, setRateForm] = useState<RateRecord | null>(null)
  const [rowForm, setRowForm] = useState<RateRowRecord | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const [ratesResult, rowsResult] = await Promise.all([listRates(), listRateRows()])
    setRates(ratesResult.data ?? [])
    setRows(rowsResult.data ?? [])
    if (ratesResult.error) setError(ratesResult.error.message)
    else if (rowsResult.error) setError(rowsResult.error.message)
    else setError(null)
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([listRates(), listRateRows()]).then(([ratesResult, rowsResult]) => {
      if (!active) return
      setRates(ratesResult.data ?? [])
      setRows(rowsResult.data ?? [])
      if (ratesResult.error) setError(ratesResult.error.message)
      else if (rowsResult.error) setError(rowsResult.error.message)
      else setError(null)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  async function saveRate() {
    if (!rateForm) return
    setSaving(true)
    const { id, ...payload } = rateForm
    const result = id ? await updateRate(id, payload) : await createRate(payload)
    setSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    setRateForm(null)
    await Promise.all([load(), refresh()])
  }

  async function saveRow() {
    if (!rowForm) return
    setSaving(true)
    const { id, ...payload } = rowForm
    const result = id ? await updateRateRow(id, payload) : await createRateRow(payload)
    setSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    setRowForm(null)
    await Promise.all([load(), refresh()])
  }

  async function removeRate(rate: RateRecord) {
    if (!window.confirm(`Delete "${rate.product}"?`)) return
    await deleteRate(rate.id)
    await Promise.all([load(), refresh()])
  }

  async function removeRow(row: RateRowRecord) {
    if (!window.confirm(`Delete "${row.product}"?`)) return
    await deleteRateRow(row.id)
    await Promise.all([load(), refresh()])
  }

  if (loading) {
    return <p className="text-sm font-semibold text-brand-600">Loading rates…</p>
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Rates</p>
          <h1 className="mt-2 text-2xl font-semibold text-brand-950 sm:text-3xl">Rates &amp; rate table</h1>
        </div>
      </div>

      {error && (
        <div className="mt-6">
          <StatusNote tone="error">{error}</StatusNote>
        </div>
      )}

      <section className="mt-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl font-semibold text-brand-950">Featured rate cards</h2>
          <AdminButton onClick={() => setRateForm({ ...emptyRate, id: '' } as RateRecord)}>
            <Plus className="size-4" aria-hidden="true" />
            Add rate
          </AdminButton>
        </div>
        <div className="surface-card mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm admin-table">
            <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
              <tr>
                <Th>Product</Th>
                <Th>Rate</Th>
                <Th>Type</Th>
                <Th>Featured</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {rates.map((rate) => (
                <tr key={rate.id}>
                  <td className="px-6 py-4 font-semibold text-brand-950" data-label="Product">{rate.product}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Rate">{rate.rate}</td>
                  <td className="px-6 py-4 text-brand-600" data-label="Type">{rate.type}</td>
                  <td className="px-6 py-4 text-brand-600" data-label="Featured">{rate.featured ? 'Yes' : 'No'}</td>
                  <td className="px-6 py-4" data-label="Actions">
                    <div className="flex gap-2">
                      <AdminButton variant="ghost" onClick={() => setRateForm(rate)}>
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit
                      </AdminButton>
                      <AdminButton variant="ghost" onClick={() => void removeRate(rate)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                        Delete
                      </AdminButton>
                    </div>
                  </td>
                </tr>
              ))}
              {rates.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-brand-500" data-label="">
                    No rate cards yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10 sm:mt-12">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl font-semibold text-brand-950">Rate table</h2>
          <AdminButton onClick={() => setRowForm({ ...emptyRow, id: '' } as RateRowRecord)}>
            <Plus className="size-4" aria-hidden="true" />
            Add row
          </AdminButton>
        </div>
        <div className="surface-card mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm admin-table">
            <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
              <tr>
                <Th>Product</Th>
                <Th>Rate</Th>
                <Th>Type</Th>
                <Th>Term</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-6 py-4 font-semibold text-brand-950" data-label="Product">{row.product}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Rate">{row.rate}</td>
                  <td className="px-6 py-4 text-brand-600" data-label="Type">{row.type}</td>
                  <td className="px-6 py-4 text-brand-600" data-label="Term">{row.term}</td>
                  <td className="px-6 py-4" data-label="Actions">
                    <div className="flex gap-2">
                      <AdminButton variant="ghost" onClick={() => setRowForm(row)}>
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit
                      </AdminButton>
                      <AdminButton variant="ghost" onClick={() => void removeRow(row)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                        Delete
                      </AdminButton>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-brand-500" data-label="">
                    No rate rows yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Modal open={rateForm !== null} title={rateForm?.id ? 'Edit rate card' : 'Add rate card'} onClose={() => setRateForm(null)}>
        {rateForm && (
          <div className="grid gap-5">
            <Field label="Product name">
              <input className="input-field" value={rateForm.product} onChange={(e) => setRateForm({ ...rateForm, product: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Rate">
                <input className="input-field" value={rateForm.rate} onChange={(e) => setRateForm({ ...rateForm, rate: e.target.value })} />
              </Field>
              <Field label="Label">
                <input className="input-field" value={rateForm.label} onChange={(e) => setRateForm({ ...rateForm, label: e.target.value })} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Type">
                <input className="input-field" value={rateForm.type} onChange={(e) => setRateForm({ ...rateForm, type: e.target.value })} />
              </Field>
              <Field label="Note">
                <input className="input-field" value={rateForm.note} onChange={(e) => setRateForm({ ...rateForm, note: e.target.value })} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-brand-800">
              <input
                type="checkbox"
                checked={rateForm.featured}
                onChange={(e) => setRateForm({ ...rateForm, featured: e.target.checked })}
                className="size-4"
              />
              Featured
            </label>
            <AdminButton onClick={() => void saveRate()} disabled={saving}>
              {saving ? 'Saving…' : 'Save rate'}
            </AdminButton>
          </div>
        )}
      </Modal>

      <Modal open={rowForm !== null} title={rowForm?.id ? 'Edit rate row' : 'Add rate row'} onClose={() => setRowForm(null)}>
        {rowForm && (
          <div className="grid gap-5">
            <Field label="Product name">
              <input className="input-field" value={rowForm.product} onChange={(e) => setRowForm({ ...rowForm, product: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Rate">
                <input className="input-field" value={rowForm.rate} onChange={(e) => setRowForm({ ...rowForm, rate: e.target.value })} />
              </Field>
              <Field label="Type">
                <input className="input-field" value={rowForm.type} onChange={(e) => setRowForm({ ...rowForm, type: e.target.value })} />
              </Field>
            </div>
            <Field label="Term">
              <input className="input-field" value={rowForm.term} onChange={(e) => setRowForm({ ...rowForm, term: e.target.value })} />
            </Field>
            <AdminButton onClick={() => void saveRow()} disabled={saving}>
              {saving ? 'Saving…' : 'Save row'}
            </AdminButton>
          </div>
        )}
      </Modal>
    </div>
  )
}

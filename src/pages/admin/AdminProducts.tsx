import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { iconOptions } from '../../data/icons'
import type { ProductRecord } from '../../services/contentApi'
import { createProduct, deleteProduct, listProducts, updateProduct } from '../../services/adminApi'
import { useContent } from '../../context/contentStore'
import { AdminButton, Field, Modal, StatusNote, Th } from './AdminUi'

const kinds = [
  { key: 'services', label: 'Services' },
  { key: 'personal', label: 'Personal' },
  { key: 'business', label: 'Business' },
  { key: 'loan', label: 'Loans' },
  { key: 'wealth', label: 'Wealth' },
] as const

type Kind = (typeof kinds)[number]['key']

const emptyProduct = (kind: Kind): ProductRecord => ({
  id: '',
  kind,
  title: '',
  description: '',
  icon: 'CircleDollarSign',
  details: [],
  to: '/contact',
  cta: '',
  sortOrder: 0,
})

export function AdminProducts() {
  const { refresh } = useContent()
  const [kind, setKind] = useState<Kind>('services')
  const [products, setProducts] = useState<ProductRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<ProductRecord | null>(null)
  const [detailsText, setDetailsText] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const result = await listProducts()
    setProducts(result.data ?? [])
    setError(result.error ? result.error.message : null)
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    listProducts().then((result) => {
      if (!active) return
      setProducts(result.data ?? [])
      setError(result.error ? result.error.message : null)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const visible = products.filter((product) => product.kind === kind)

  function openEditor(product: ProductRecord) {
    setForm(product)
    setDetailsText(product.details.join('\n'))
  }

  async function save() {
    if (!form) return
    setSaving(true)
    const details = detailsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    const { id, ...payload } = { ...form, details }
    const result = id ? await updateProduct(id, payload) : await createProduct(payload)
    setSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    setForm(null)
    await Promise.all([load(), refresh()])
  }

  async function remove(product: ProductRecord) {
    if (!window.confirm(`Delete "${product.title}"?`)) return
    await deleteProduct(product.id)
    await Promise.all([load(), refresh()])
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Products</p>
          <h1 className="mt-2 text-2xl font-semibold text-brand-950 sm:text-3xl">Products &amp; services</h1>
        </div>
        <AdminButton onClick={() => openEditor(emptyProduct(kind))}>
          <Plus className="size-4" aria-hidden="true" />
          Add {kind === 'services' ? 'service' : 'product'}
        </AdminButton>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Product categories">
        {kinds.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={kind === item.key}
            onClick={() => setKind(item.key)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              kind === item.key ? 'bg-brand-950 text-white' : 'bg-white text-brand-700 hover:bg-brand-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-6">
          <StatusNote tone="error">{error}</StatusNote>
        </div>
      )}

      <div className="surface-card mt-6 overflow-x-auto">
        {loading ? (
          <p className="px-6 py-8 text-sm font-semibold text-brand-600">Loading…</p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm admin-table">
            <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
              <tr>
                <Th>Title</Th>
                <Th>Icon</Th>
                <Th>Link</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {visible.map((product) => (
                <tr key={product.id}>
                  <td className="px-6 py-4" data-label="Title">
                    <span className="block font-semibold text-brand-950">{product.title}</span>
                    <span className="block text-xs text-brand-500">{product.description}</span>
                  </td>
                  <td className="px-6 py-4 text-brand-600" data-label="Icon">{product.icon}</td>
                  <td className="px-6 py-4 text-brand-600" data-label="Link">{product.to}</td>
                  <td className="px-6 py-4" data-label="Actions">
                    <div className="flex gap-2">
                      <AdminButton variant="ghost" onClick={() => openEditor(product)}>
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit
                      </AdminButton>
                      <AdminButton variant="ghost" onClick={() => void remove(product)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                        Delete
                      </AdminButton>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-brand-500" data-label="">
                    No {kind} items yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={form !== null} title={form?.id ? 'Edit item' : 'Add item'} onClose={() => setForm(null)}>
        {form && (
          <div className="grid gap-5">
            <Field label="Title">
              <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="Description">
              <textarea
                className="input-field resize-y"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Icon">
                <select className="input-field" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
                  {iconOptions.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Link path">
                <input className="input-field" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} />
              </Field>
            </div>
            {form.kind === 'services' ? (
              <Field label="Call to action">
                <input className="input-field" value={form.cta} onChange={(e) => setForm({ ...form, cta: e.target.value })} />
              </Field>
            ) : (
              <Field label="Details (one per line)">
                <textarea
                  className="input-field resize-y"
                  rows={4}
                  value={detailsText}
                  onChange={(e) => setDetailsText(e.target.value)}
                />
              </Field>
            )}
            <AdminButton onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save item'}
            </AdminButton>
          </div>
        )}
      </Modal>
    </div>
  )
}

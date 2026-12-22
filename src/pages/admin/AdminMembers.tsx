import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import type { MemberRecord } from '../../services/adminApi'
import { createMember, deleteMember, listMembers, updateMember } from '../../services/adminApi'
import { AdminButton, Field, Modal, StatusNote, Th } from './AdminUi'

const emptyMember = { id: '', email: '', name: '', phone: '', address: '', idDocumentName: '', idDocumentData: '', proofOfAddressName: '', proofOfAddressData: '', status: 'pending' as const, suspended: false, irsHold: false, accountType: 'personal' as const }

function statusLabel(status: MemberRecord['status']) {
  if (status === 'approved') return 'Approved'
  if (status === 'rejected') return 'Rejected'
  return 'Pending'
}

function statusBadgeStyle(status: MemberRecord['status']) {
  if (status === 'approved') return 'bg-brand-50 text-brand-700'
  if (status === 'rejected') return 'bg-red-50 text-red-700'
  return 'bg-gold-50 text-gold-700'
}

const accountTypeLabels: Record<MemberRecord['accountType'], string> = {
  personal: 'Personal',
  business: 'Business',
  loans: 'Lending',
  wealth: 'Wealth',
  investment: 'Investment',
}

const MAX_KYC_BYTES = 2 * 1024 * 1024

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('file_read_failed'))
    reader.readAsDataURL(file)
  })
}

export function AdminMembers() {
  const [members, setMembers] = useState<MemberRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<MemberRecord | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const result = await listMembers()
    setMembers(result.data ?? [])
    setError(result.error ? result.error.message : null)
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    listMembers().then((result) => {
      if (!active) return
      setMembers(result.data ?? [])
      setError(result.error ? result.error.message : null)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  async function save() {
    if (!form) return
    setSaving(true)
    const { id, ...payload } = form
    const result = id ? await updateMember(id, payload) : await createMember(payload)
    setSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    setForm(null)
    await load()
  }

  async function toggleSuspend(member: MemberRecord) {
    await updateMember(member.id, { suspended: !member.suspended })
    await load()
  }

  async function toggleIrsHold(member: MemberRecord) {
    await updateMember(member.id, { irsHold: !member.irsHold })
    await load()
  }

  async function setStatus(member: MemberRecord, status: 'approved' | 'rejected') {
    await updateMember(member.id, { status })
    await load()
  }

  async function remove(member: MemberRecord) {
    if (!window.confirm(`Delete ${member.email}?`)) return
    await deleteMember(member.id)
    await load()
  }

  async function replaceDocument(kind: 'id' | 'proof', file: File | undefined) {
    if (!form || !file) return
    if (file.size > MAX_KYC_BYTES) {
      setError('Each uploaded file must be 2MB or smaller.')
      return
    }
    try {
      const data = await readFileAsDataUrl(file)
      setError(null)
      if (kind === 'id') {
        setForm({ ...form, idDocumentName: file.name, idDocumentData: data })
      } else {
        setForm({ ...form, proofOfAddressName: file.name, proofOfAddressData: data })
      }
    } catch {
      setError('We could not read the selected file. Please try again.')
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Members</p>
          <h1 className="mt-2 text-2xl font-semibold text-brand-950 sm:text-3xl">Member accounts</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-brand-600">
            Accounts are created automatically when someone signs in on the public site. You can also
            add, edit, suspend, or remove them here.
          </p>
        </div>
        <AdminButton onClick={() => setForm({ ...emptyMember } as MemberRecord)}>
          <Plus className="size-4" aria-hidden="true" />
          Add member
        </AdminButton>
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
                <Th>Email</Th>
                <Th>Name</Th>
                <Th>Account</Th>
                <Th>Status</Th>
                <Th>Last sign-in</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {members.map((member) => (
                <tr key={member.id}>
                  <td className="px-6 py-4 font-semibold text-brand-950" data-label="Email">{member.email}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Name">{member.name || '—'}</td>
                  <td className="px-6 py-4" data-label="Account">
                    <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-brand-500">
                      {accountTypeLabels[member.accountType] ?? member.accountType}
                    </span>
                    <span className="block font-mono text-sm text-brand-950">
                      {member.accountNumber ?? '—'}
                    </span>
                    <span className="block text-xs text-brand-500">
                      Routing {member.routingNumber ?? '—'}
                    </span>
                  </td>
                  <td className="px-6 py-4" data-label="Status">
                    <div className="flex flex-wrap gap-1">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeStyle(member.status)}`}
                      >
                        {statusLabel(member.status)}
                      </span>
                      {member.suspended && (
                        <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                          Suspended
                        </span>
                      )}
                      {member.irsHold && (
                        <span className="rounded-full bg-gold-50 px-3 py-1 text-xs font-semibold text-gold-700">
                          IRS hold
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-brand-600" data-label="Last sign-in">
                    {member.signedInAt ? new Date(member.signedInAt).toLocaleString() : '—'}
                  </td>
                  <td className="px-6 py-4" data-label="Actions">
                    <div className="flex flex-wrap gap-2">
                      <AdminButton variant="ghost" onClick={() => setForm(member)}>
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit
                      </AdminButton>
                      {member.status !== 'approved' && (
                        <AdminButton variant="ghost" onClick={() => void setStatus(member, 'approved')}>
                          Approve
                        </AdminButton>
                      )}
                      {member.status !== 'rejected' && (
                        <AdminButton variant="ghost" onClick={() => void setStatus(member, 'rejected')}>
                          Reject
                        </AdminButton>
                      )}
                      <AdminButton variant="ghost" onClick={() => void toggleSuspend(member)}>
                        {member.suspended ? 'Unsuspend' : 'Suspend'}
                      </AdminButton>
                      <AdminButton variant="ghost" onClick={() => void toggleIrsHold(member)}>
                        {member.irsHold ? 'Release IRS hold' : 'IRS hold'}
                      </AdminButton>
                      <AdminButton variant="ghost" onClick={() => void remove(member)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                        Delete
                      </AdminButton>
                    </div>
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-brand-500" data-label="">
                    No members yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={form !== null} title={form?.id ? 'Edit member' : 'Add member'} onClose={() => setForm(null)}>
        {form && (
          <div className="grid gap-5">
            <Field label="Email">
              <input
                className="input-field"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <Field label="Name">
              <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Phone (for SMS alerts)">
              <input className="input-field" type="tel" value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 (555) 000-0000" />
            </Field>
            <Field label="Address">
              <textarea className="input-field min-h-20 resize-y" value={form.address ?? ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status">
                <select
                  className="input-field"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as MemberRecord['status'] })}
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </Field>
              <Field label="Account type">
                <select
                  className="input-field"
                  value={form.accountType}
                  onChange={(e) => setForm({ ...form, accountType: e.target.value as MemberRecord['accountType'] })}
                >
                  {(Object.keys(accountTypeLabels) as MemberRecord['accountType'][]).map((type) => (
                    <option key={type} value={type}>
                      {accountTypeLabels[type]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-brand-100 bg-brand-50/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">ID card</p>
                {form.idDocumentData ? (
                  <a className="mt-2 inline-block break-all text-sm font-semibold text-brand-800 underline" href={form.idDocumentData} target="_blank" rel="noreferrer">
                    {form.idDocumentName || 'View uploaded ID'}
                  </a>
                ) : (
                  <p className="mt-2 text-sm text-brand-600">No ID uploaded.</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer text-xs font-semibold text-brand-800 underline">
                    {form.idDocumentData ? 'Replace ID' : 'Upload ID'}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="sr-only"
                      onChange={(e) => void replaceDocument('id', e.target.files?.[0])}
                    />
                  </label>
                  {form.idDocumentData && (
                    <button
                      type="button"
                      className="text-xs font-semibold text-red-700 underline"
                      onClick={() => setForm({ ...form, idDocumentName: '', idDocumentData: '' })}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              <div className="rounded-2xl border border-brand-100 bg-brand-50/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">Proof of address</p>
                {form.proofOfAddressData ? (
                  <a className="mt-2 inline-block break-all text-sm font-semibold text-brand-800 underline" href={form.proofOfAddressData} target="_blank" rel="noreferrer">
                    {form.proofOfAddressName || 'View proof of address'}
                  </a>
                ) : (
                  <p className="mt-2 text-sm text-brand-600">No proof uploaded.</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer text-xs font-semibold text-brand-800 underline">
                    {form.proofOfAddressData ? 'Replace proof' : 'Upload proof'}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="sr-only"
                      onChange={(e) => void replaceDocument('proof', e.target.files?.[0])}
                    />
                  </label>
                  {form.proofOfAddressData && (
                    <button
                      type="button"
                      className="text-xs font-semibold text-red-700 underline"
                      onClick={() => setForm({ ...form, proofOfAddressName: '', proofOfAddressData: '' })}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-brand-800">
              <input
                type="checkbox"
                checked={form.suspended}
                onChange={(e) => setForm({ ...form, suspended: e.target.checked })}
                className="size-4"
              />
              Suspended
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-brand-800">
              <input
                type="checkbox"
                checked={form.irsHold}
                onChange={(e) => setForm({ ...form, irsHold: e.target.checked })}
                className="size-4"
              />
              IRS hold
            </label>
            <AdminButton onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save member'}
            </AdminButton>
          </div>
        )}
      </Modal>
    </div>
  )
}

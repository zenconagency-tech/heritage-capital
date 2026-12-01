import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import type { MemberRecord } from '../../services/adminApi'
import { createMember, deleteMember, listMembers, updateMember } from '../../services/adminApi'
import { AdminButton, Field, Modal, StatusNote, Th } from './AdminUi'

const emptyMember = { id: '', email: '', name: '', suspended: false, irsHold: false }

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

  async function remove(member: MemberRecord) {
    if (!window.confirm(`Delete ${member.email}?`)) return
    await deleteMember(member.id)
    await load()
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Members</p>
          <h1 className="mt-2 text-3xl font-semibold text-brand-950">Member accounts</h1>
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

      <div className="surface-card mt-6 overflow-hidden">
        {loading ? (
          <p className="px-6 py-8 text-sm font-semibold text-brand-600">Loading…</p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
              <tr>
                <Th>Email</Th>
                <Th>Name</Th>
                <Th>Status</Th>
                <Th>Last sign-in</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {members.map((member) => (
                <tr key={member.id}>
                  <td className="px-6 py-4 font-semibold text-brand-950">{member.email}</td>
                  <td className="px-6 py-4 text-brand-700">{member.name || '—'}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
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
                      {!member.suspended && !member.irsHold && (
                        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                          Active
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-brand-600">
                    {member.signedInAt ? new Date(member.signedInAt).toLocaleString() : '—'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      <AdminButton variant="ghost" onClick={() => setForm(member)}>
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit
                      </AdminButton>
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
                  <td colSpan={5} className="px-6 py-8 text-center text-brand-500">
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

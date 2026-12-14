import { useCallback, useEffect, useState } from 'react'
import { CreditCard, Pencil, Plus, Trash2 } from 'lucide-react'
import type { AdminCardRecord, CardSettingsRecord, MemberRecord } from '../../services/adminApi'
import {
  createCard,
  deleteCard,
  fetchAdminCardSettings,
  listCards,
  listMembers,
  updateAdminCardSettings,
  updateCard,
} from '../../services/adminApi'
import { AdminButton, Field, Modal, StatusNote, Th } from './AdminUi'

type CardForm = {
  id: string
  memberEmail: string
  label: string
  holder: string
  number: string
  expiry: string
  network: 'VISA' | 'Mastercard'
  tint: 'navy' | 'gold'
  frozen: boolean
}

const emptySettings: CardSettingsRecord = {
  cardsEnabled: true,
  issuanceFeeUsd: 25,
  issuanceNote: 'Card issuance fees are debited from your available account balance.',
}

const emptyForm = (memberEmail = ''): CardForm => ({
  id: '',
  memberEmail,
  label: 'Virtual card',
  holder: '',
  number: '',
  expiry: '',
  network: 'VISA',
  tint: 'navy',
  frozen: false,
})

export function AdminCards() {
  const [cards, setCards] = useState<AdminCardRecord[]>([])
  const [members, setMembers] = useState<MemberRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<CardForm | null>(null)
  const [saving, setSaving] = useState(false)
  const [settings, setSettings] = useState<CardSettingsRecord>(emptySettings)
  const [feeInput, setFeeInput] = useState(String(emptySettings.issuanceFeeUsd))
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [cardResult, memberResult, settingsResult] = await Promise.all([
      listCards(),
      listMembers(),
      fetchAdminCardSettings(),
    ])
    setCards(cardResult.data ?? [])
    setMembers(memberResult.data ?? [])
    if (settingsResult.data?.settings) {
      setSettings(settingsResult.data.settings)
      setFeeInput(String(settingsResult.data.settings.issuanceFeeUsd))
    }
    setError(cardResult.error?.message ?? memberResult.error?.message ?? settingsResult.error?.message ?? null)
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([listCards(), listMembers(), fetchAdminCardSettings()]).then(
      ([cardResult, memberResult, settingsResult]) => {
        if (!active) return
        setCards(cardResult.data ?? [])
        setMembers(memberResult.data ?? [])
        if (settingsResult.data?.settings) {
          setSettings(settingsResult.data.settings)
          setFeeInput(String(settingsResult.data.settings.issuanceFeeUsd))
        }
        setError(cardResult.error?.message ?? memberResult.error?.message ?? settingsResult.error?.message ?? null)
        setLoading(false)
      },
    )
    return () => {
      active = false
    }
  }, [])

  function openEditor(card?: AdminCardRecord) {
    if (card) {
      setForm({
        id: card.id,
        memberEmail: card.memberEmail,
        label: card.label,
        holder: card.holder,
        number: card.number,
        expiry: card.expiry,
        network: card.network,
        tint: card.tint,
        frozen: card.frozen,
      })
    } else {
      setForm(emptyForm(members[0]?.email ?? ''))
    }
  }

  async function saveSettings() {
    const issuanceFeeUsd = Number(feeInput)
    if (!Number.isFinite(issuanceFeeUsd) || issuanceFeeUsd < 0) {
      setError('Card price must be zero or greater.')
      return
    }
    setSettingsSaving(true)
    setSettingsNotice(null)
    const result = await updateAdminCardSettings({ ...settings, issuanceFeeUsd })
    setSettingsSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    if (result.data?.settings) {
      setSettings(result.data.settings)
      setFeeInput(String(result.data.settings.issuanceFeeUsd))
    }
    setError(null)
    setSettingsNotice('Card pricing and application controls saved.')
  }

  async function save() {
    if (!form) return
    if (!form.memberEmail.trim()) {
      setError('Member email is required.')
      return
    }
    setSaving(true)
    const base = {
      memberEmail: form.memberEmail.trim(),
      label: form.label.trim() || 'Virtual card',
      holder: form.holder.trim(),
      network: form.network,
      tint: form.tint,
      frozen: form.frozen,
    }
    const result = form.id
      ? await updateCard(form.id, {
          ...base,
          ...(form.number.trim() ? { number: form.number.trim() } : {}),
          ...(form.expiry.trim() ? { expiry: form.expiry.trim() } : {}),
        })
      : await createCard({ ...base, number: form.number.trim(), expiry: form.expiry.trim() })
    setSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    setForm(null)
    setError(null)
    await load()
  }

  async function remove(card: AdminCardRecord) {
    if (!window.confirm(`Delete ${card.label} ending ${card.number.slice(-4)} for ${card.memberEmail}?`)) return
    const result = await deleteCard(card.id)
    if (result.error) {
      setError(result.error.message)
      return
    }
    await load()
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Cards</p>
          <h1 className="mt-2 text-2xl font-semibold text-brand-950 sm:text-3xl">Card management</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-brand-600">
            Set the member card price, review issued cards, and edit or remove any card across all accounts.
          </p>
        </div>
        <AdminButton onClick={() => openEditor()}>
          <Plus className="size-4" aria-hidden="true" />
          Add card
        </AdminButton>
      </div>

      {error && (
        <div className="mt-6">
          <StatusNote tone="error">{error}</StatusNote>
        </div>
      )}

      <div className="surface-card mt-6 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="eyebrow">Card pricing</p>
            <h2 className="mt-1 text-xl font-semibold text-brand-950">Issuance controls</h2>
            <p className="mt-1 max-w-2xl text-sm text-brand-600">
              Members pay this price from their available balance when they apply for a card. Admin-issued cards do
              not debit a member balance.
            </p>
          </div>
          <AdminButton onClick={() => void saveSettings()} disabled={settingsSaving}>
            {settingsSaving ? 'Saving…' : 'Save controls'}
          </AdminButton>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex items-start gap-3 rounded-2xl border border-brand-100 p-4">
            <input
              type="checkbox"
              checked={settings.cardsEnabled}
              onChange={(event) => {
                setSettings({ ...settings, cardsEnabled: event.target.checked })
                setSettingsNotice(null)
              }}
              className="mt-0.5 size-4 rounded border-brand-300 accent-brand-700"
            />
            <span>
              <span className="block text-sm font-semibold text-brand-950">Allow member applications</span>
              <span className="mt-0.5 block text-xs text-brand-500">
                When off, members cannot apply for or activate a new card.
              </span>
            </span>
          </label>
          <Field label="Card price (USD)" hint="Charged to the member's available balance on activation.">
            <input
              className="input-field"
              type="number"
              min="0"
              step="0.01"
              value={feeInput}
              onChange={(event) => {
                setFeeInput(event.target.value)
                setSettingsNotice(null)
              }}
            />
          </Field>
        </div>

        <div className="mt-4">
          <Field label="Member application note" hint="Shown under the card application panel.">
            <textarea
              className="input-field min-h-[84px]"
              maxLength={240}
              value={settings.issuanceNote}
              onChange={(event) => {
                setSettings({ ...settings, issuanceNote: event.target.value })
                setSettingsNotice(null)
              }}
            />
          </Field>
        </div>

        {settingsNotice && (
          <div className="mt-4">
            <StatusNote tone="success">{settingsNotice}</StatusNote>
          </div>
        )}
      </div>

      <div className="surface-card mt-6 overflow-x-auto">
        {loading ? (
          <p className="px-6 py-8 text-sm font-semibold text-brand-600">Loading…</p>
        ) : (
          <table className="w-full min-w-[1040px] text-left text-sm admin-table">
            <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
              <tr>
                <Th>Member</Th>
                <Th>Card</Th>
                <Th>Holder</Th>
                <Th>Number</Th>
                <Th>Expiry</Th>
                <Th>Network</Th>
                <Th>Status</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {cards.map((card) => (
                <tr key={card.id}>
                  <td className="px-6 py-4 font-semibold text-brand-950" data-label="Member">{card.memberEmail}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Card">{card.label}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Holder">{card.holder || '—'}</td>
                  <td className="px-6 py-4 font-mono text-xs text-brand-700" data-label="Number">
                    •••• •••• •••• {card.number.slice(-4)}
                  </td>
                  <td className="px-6 py-4 text-brand-700" data-label="Expiry">{card.expiry}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Network">{card.network}</td>
                  <td className="px-6 py-4" data-label="Status">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                        card.frozen ? 'bg-red-50 text-red-700' : 'bg-brand-50 text-brand-700'
                      }`}
                    >
                      {card.frozen ? 'Frozen' : 'Active'}
                    </span>
                  </td>
                  <td className="px-6 py-4" data-label="Actions">
                    <div className="flex gap-2">
                      <AdminButton variant="ghost" onClick={() => openEditor(card)}>
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit
                      </AdminButton>
                      <AdminButton variant="ghost" onClick={() => void remove(card)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                        Delete
                      </AdminButton>
                    </div>
                  </td>
                </tr>
              ))}
              {cards.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-brand-500" data-label="">
                    No cards have been issued yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={form !== null} title={form?.id ? 'Edit card' : 'Add card'} onClose={() => setForm(null)}>
        {form && (
          <div className="grid gap-5">
            <Field label="Member email">
              <input
                className="input-field"
                type="email"
                list="card-member-emails"
                value={form.memberEmail}
                onChange={(event) => setForm({ ...form, memberEmail: event.target.value })}
              />
              <datalist id="card-member-emails">
                {members.map((member) => (
                  <option key={member.id} value={member.email} />
                ))}
              </datalist>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Card name">
                <input
                  className="input-field"
                  value={form.label}
                  maxLength={60}
                  onChange={(event) => setForm({ ...form, label: event.target.value })}
                />
              </Field>
              <Field label="Holder name">
                <input
                  className="input-field"
                  value={form.holder}
                  placeholder="Printed on the card"
                  onChange={(event) => setForm({ ...form, holder: event.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Card number" hint="Leave blank when adding a card to generate one automatically.">
                <input
                  className="input-field font-mono text-xs"
                  value={form.number}
                  inputMode="numeric"
                  maxLength={19}
                  onChange={(event) => setForm({ ...form, number: event.target.value })}
                />
              </Field>
              <Field label="Expiry" hint="Use MM/YY. Leave blank to generate a four-year expiry.">
                <input
                  className="input-field"
                  value={form.expiry}
                  placeholder="MM/YY"
                  maxLength={5}
                  onChange={(event) => setForm({ ...form, expiry: event.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Network">
                <select
                  className="input-field"
                  value={form.network}
                  onChange={(event) =>
                    setForm({ ...form, network: event.target.value === 'Mastercard' ? 'Mastercard' : 'VISA' })
                  }
                >
                  <option value="VISA">VISA</option>
                  <option value="Mastercard">Mastercard</option>
                </select>
              </Field>
              <Field label="Design">
                <select
                  className="input-field"
                  value={form.tint}
                  onChange={(event) => setForm({ ...form, tint: event.target.value === 'gold' ? 'gold' : 'navy' })}
                >
                  <option value="navy">Navy</option>
                  <option value="gold">Gold</option>
                </select>
              </Field>
            </div>
            <label className="flex items-center gap-3 rounded-2xl border border-brand-100 p-4">
              <input
                type="checkbox"
                checked={form.frozen}
                onChange={(event) => setForm({ ...form, frozen: event.target.checked })}
                className="size-4 rounded border-brand-300 accent-brand-700"
              />
              <span className="text-sm font-semibold text-brand-950">Card is frozen</span>
            </label>
            <AdminButton onClick={() => void save()} disabled={saving}>
              <CreditCard className="size-4" aria-hidden="true" />
              {saving ? 'Saving…' : form.id ? 'Save card' : 'Issue card'}
            </AdminButton>
          </div>
        )}
      </Modal>
    </div>
  )
}

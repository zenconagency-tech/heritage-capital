import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import type { CryptoSettingsRecord, InvestmentRecord, MemberRecord } from '../../services/adminApi'
import {
  createInvestment,
  deleteInvestment,
  fetchAdminCryptoSettings,
  listInvestments,
  listMembers,
  updateAdminCryptoSettings,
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
  priceUsd: string
  network: string
  receiveAddress: string
  receiveMemo: string
}

const emptyForm = (memberEmail = ''): InvestmentForm => ({
  id: '',
  memberEmail,
  symbol: '',
  name: '',
  units: '',
  valueUsd: '',
  priceUsd: '',
  network: '',
  receiveAddress: '',
  receiveMemo: '',
})

const emptyCryptoSettings: CryptoSettingsRecord = {
  sendEnabled: true,
  receiveEnabled: true,
  buyEnabled: true,
  sellEnabled: true,
  allowBalanceFunding: true,
  allowCardFunding: true,
  minSendUsd: 10,
  minTradeUsd: 10,
  maxTradeUsd: 25000,
  cardFeePercent: 2.5,
  confirmationNote: 'Only send supported assets on the stated network. Blockchain transfers are irreversible.',
  tradeConfirmationNote: 'Crypto prices are set by your advisor and may change before settlement.',
}

function formatUsd(value: number) {
  return `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
}

function PolicyToggle({
  checked,
  onChange,
  title,
  description,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  title: string
  description: string
}) {
  return (
    <label className="flex items-start gap-3 rounded-2xl border border-brand-100 p-4">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 rounded border-brand-300 accent-brand-700"
      />
      <span>
        <span className="block text-sm font-semibold text-brand-950">{title}</span>
        <span className="mt-0.5 block text-xs text-brand-500">{description}</span>
      </span>
    </label>
  )
}

export function AdminInvestments() {
  const [investments, setInvestments] = useState<InvestmentRecord[]>([])
  const [members, setMembers] = useState<MemberRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<InvestmentForm | null>(null)
  const [saving, setSaving] = useState(false)
  const [cryptoSettings, setCryptoSettings] = useState<CryptoSettingsRecord>(emptyCryptoSettings)
  const [minSendInput, setMinSendInput] = useState(String(emptyCryptoSettings.minSendUsd))
  const [minTradeInput, setMinTradeInput] = useState(String(emptyCryptoSettings.minTradeUsd))
  const [maxTradeInput, setMaxTradeInput] = useState(String(emptyCryptoSettings.maxTradeUsd))
  const [cardFeeInput, setCardFeeInput] = useState(String(emptyCryptoSettings.cardFeePercent))
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [invResult, memResult, settingsResult] = await Promise.all([
      listInvestments(),
      listMembers(),
      fetchAdminCryptoSettings(),
    ])
    setInvestments(invResult.data ?? [])
    setMembers(memResult.data ?? [])
    if (settingsResult.data?.settings) {
      setCryptoSettings(settingsResult.data.settings)
      setMinSendInput(String(settingsResult.data.settings.minSendUsd))
      setMinTradeInput(String(settingsResult.data.settings.minTradeUsd))
      setMaxTradeInput(String(settingsResult.data.settings.maxTradeUsd))
      setCardFeeInput(String(settingsResult.data.settings.cardFeePercent))
    }
    setError(invResult.error?.message ?? memResult.error?.message ?? settingsResult.error?.message ?? null)
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([listInvestments(), listMembers(), fetchAdminCryptoSettings()]).then(
      ([invResult, memResult, settingsResult]) => {
        if (!active) return
        setInvestments(invResult.data ?? [])
        setMembers(memResult.data ?? [])
        if (settingsResult.data?.settings) {
          setCryptoSettings(settingsResult.data.settings)
          setMinSendInput(String(settingsResult.data.settings.minSendUsd))
          setMinTradeInput(String(settingsResult.data.settings.minTradeUsd))
          setMaxTradeInput(String(settingsResult.data.settings.maxTradeUsd))
          setCardFeeInput(String(settingsResult.data.settings.cardFeePercent))
        }
        setError(invResult.error?.message ?? memResult.error?.message ?? settingsResult.error?.message ?? null)
        setLoading(false)
      },
    )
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
        priceUsd: String(investment.priceUsd ?? 0),
        network: investment.network ?? '',
        receiveAddress: investment.receiveAddress ?? '',
        receiveMemo: investment.receiveMemo ?? '',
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
    const priceUsd = Number(form.priceUsd)
    if (!Number.isFinite(priceUsd) || priceUsd <= 0) {
      setError('Enter the current USD price per unit so members can trade this asset.')
      return
    }
    setSaving(true)
    const payload = {
      memberEmail: form.memberEmail.trim(),
      symbol: form.symbol.trim(),
      name: form.name.trim(),
      units: Number(form.units) || 0,
      valueUsd: Number(form.valueUsd) || 0,
      priceUsd: Number(form.priceUsd) || 0,
      network: form.network.trim(),
      receiveAddress: form.receiveAddress.trim(),
      receiveMemo: form.receiveMemo.trim(),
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

  async function saveSettings() {
    const minSendUsd = Number(minSendInput)
    const minTradeUsd = Number(minTradeInput)
    const maxTradeUsd = Number(maxTradeInput)
    const cardFeePercent = Number(cardFeeInput)
    if (!Number.isFinite(minSendUsd) || minSendUsd < 0) {
      setError('Minimum send amount must be zero or greater.')
      return
    }
    if (!Number.isFinite(minTradeUsd) || minTradeUsd <= 0) {
      setError('Minimum trade amount must be greater than zero.')
      return
    }
    if (!Number.isFinite(maxTradeUsd) || maxTradeUsd < minTradeUsd) {
      setError('Maximum trade amount must be at least the minimum.')
      return
    }
    if (!Number.isFinite(cardFeePercent) || cardFeePercent < 0 || cardFeePercent > 15) {
      setError('Card fee must be between 0% and 15%.')
      return
    }
    setSettingsSaving(true)
    setSettingsNotice(null)
    const result = await updateAdminCryptoSettings({
      ...cryptoSettings,
      minSendUsd,
      minTradeUsd,
      maxTradeUsd,
      cardFeePercent,
    })
    setSettingsSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    if (result.data?.settings) {
      setCryptoSettings(result.data.settings)
      setMinSendInput(String(result.data.settings.minSendUsd))
      setMinTradeInput(String(result.data.settings.minTradeUsd))
      setMaxTradeInput(String(result.data.settings.maxTradeUsd))
      setCardFeeInput(String(result.data.settings.cardFeePercent))
    }
    setError(null)
    setSettingsNotice('Crypto send, receive and conversion controls saved.')
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Wallets</p>
          <h1 className="mt-2 text-2xl font-semibold text-brand-950 sm:text-3xl">Crypto wallets</h1>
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

      <div className="surface-card mt-6 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="eyebrow">Crypto controls</p>
            <h2 className="mt-1 text-xl font-semibold text-brand-950">Crypto policy</h2>
            <p className="mt-1 max-w-2xl text-sm text-brand-600">
              These controls apply to every member wallet. Per-asset prices, networks and receive addresses
              are configured in the wallet list below.
            </p>
          </div>
          <AdminButton onClick={() => void saveSettings()} disabled={settingsSaving}>
            {settingsSaving ? 'Saving…' : 'Save controls'}
          </AdminButton>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <PolicyToggle
            checked={cryptoSettings.sendEnabled}
            onChange={(checked) => {
              setCryptoSettings({ ...cryptoSettings, sendEnabled: checked })
              setSettingsNotice(null)
            }}
            title="Allow member sends"
            description="Members can transfer funded assets to an external wallet."
          />
          <PolicyToggle
            checked={cryptoSettings.receiveEnabled}
            onChange={(checked) => {
              setCryptoSettings({ ...cryptoSettings, receiveEnabled: checked })
              setSettingsNotice(null)
            }}
            title="Show receive addresses"
            description="Members can view and copy deposit addresses."
          />
          <PolicyToggle
            checked={cryptoSettings.buyEnabled}
            onChange={(checked) => {
              setCryptoSettings({ ...cryptoSettings, buyEnabled: checked })
              setSettingsNotice(null)
            }}
            title="Allow crypto purchases"
            description="Members can buy supported assets from the dashboard."
          />
          <PolicyToggle
            checked={cryptoSettings.sellEnabled}
            onChange={(checked) => {
              setCryptoSettings({ ...cryptoSettings, sellEnabled: checked })
              setSettingsNotice(null)
            }}
            title="Allow crypto sales"
            description="Members can sell holdings back to their account balance."
          />
          <PolicyToggle
            checked={cryptoSettings.allowBalanceFunding}
            onChange={(checked) => {
              setCryptoSettings({ ...cryptoSettings, allowBalanceFunding: checked })
              setSettingsNotice(null)
            }}
            title="Fund purchases with balance"
            description="Members can pay for crypto using settled account cash."
          />
          <PolicyToggle
            checked={cryptoSettings.allowCardFunding}
            onChange={(checked) => {
              setCryptoSettings({ ...cryptoSettings, allowCardFunding: checked })
              setSettingsNotice(null)
            }}
            title="Fund purchases with cards"
            description="Members can pay with a saved debit or credit card."
          />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Minimum send (USD)" hint="Sends below this value are rejected.">
            <input
              className="input-field"
              type="number"
              min="0"
              step="0.01"
              value={minSendInput}
              onChange={(e) => {
                setMinSendInput(e.target.value)
                setSettingsNotice(null)
              }}
            />
          </Field>
          <Field label="Minimum trade (USD)" hint="Applies to buys and sells.">
            <input
              className="input-field"
              type="number"
              min="0.01"
              step="0.01"
              value={minTradeInput}
              onChange={(e) => {
                setMinTradeInput(e.target.value)
                setSettingsNotice(null)
              }}
            />
          </Field>
          <Field label="Maximum trade (USD)" hint="Caps a single conversion.">
            <input
              className="input-field"
              type="number"
              min="0.01"
              step="0.01"
              value={maxTradeInput}
              onChange={(e) => {
                setMaxTradeInput(e.target.value)
                setSettingsNotice(null)
              }}
            />
          </Field>
          <Field label="Card fee (%)" hint="Added to card-funded purchases.">
            <input
              className="input-field"
              type="number"
              min="0"
              max="15"
              step="0.01"
              value={cardFeeInput}
              onChange={(e) => {
                setCardFeeInput(e.target.value)
                setSettingsNotice(null)
              }}
            />
          </Field>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Send confirmation note" hint="Shown in the member send panel.">
            <textarea
              className="input-field min-h-[84px]"
              maxLength={240}
              value={cryptoSettings.confirmationNote}
              onChange={(e) => {
                setCryptoSettings({ ...cryptoSettings, confirmationNote: e.target.value })
                setSettingsNotice(null)
              }}
            />
          </Field>
          <Field label="Trade confirmation note" hint="Shown beneath the buy and sell form.">
            <textarea
              className="input-field min-h-[84px]"
              maxLength={240}
              value={cryptoSettings.tradeConfirmationNote}
              onChange={(e) => {
                setCryptoSettings({ ...cryptoSettings, tradeConfirmationNote: e.target.value })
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
          <table className="w-full min-w-[1120px] text-left text-sm admin-table">
            <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
              <tr>
                <Th>Member</Th>
                <Th>Asset</Th>
                <Th>Name</Th>
                <Th>Network</Th>
                <Th>Receive address</Th>
                <Th>Units</Th>
                <Th>Value</Th>
                <Th>Price</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {investments.map((investment) => (
                <tr key={investment.id}>
                  <td className="px-6 py-4 font-semibold text-brand-950" data-label="Member">{investment.memberEmail}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Asset">{investment.symbol}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Name">{investment.name || '—'}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Network">{investment.network || '—'}</td>
                  <td className="max-w-[200px] truncate px-6 py-4 font-mono text-xs text-brand-700" data-label="Receive address">
                    {investment.receiveAddress || '—'}
                  </td>
                  <td className="px-6 py-4 text-brand-700" data-label="Units">{investment.units}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Value">{formatUsd(investment.valueUsd)}</td>
                  <td className="px-6 py-4 text-brand-700" data-label="Price">
                    {investment.priceUsd > 0 ? (
                      formatUsd(investment.priceUsd)
                    ) : (
                      <span className="font-semibold text-amber-600">Not set</span>
                    )}
                  </td>
                  <td className="px-6 py-4" data-label="Actions">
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
                  <td colSpan={9} className="px-6 py-8 text-center text-brand-500" data-label="">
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
            <div className="grid gap-4 sm:grid-cols-2">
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
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Network" hint="Members see this beside the receive address.">
                <input
                  className="input-field"
                  value={form.network}
                  placeholder="Bitcoin"
                  onChange={(e) => setForm({ ...form, network: e.target.value })}
                />
              </Field>
              <Field label="Receive memo / tag" hint="Optional; required by some exchanges.">
                <input
                  className="input-field"
                  value={form.receiveMemo}
                  placeholder="Optional"
                  onChange={(e) => setForm({ ...form, receiveMemo: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Receive address" hint="Leave blank to hide the address from the member's receive screen.">
              <input
                className="input-field font-mono text-xs"
                value={form.receiveAddress}
                placeholder="Wallet address"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setForm({ ...form, receiveAddress: e.target.value })}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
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
              <Field label="Price per unit (USD)" hint="Required for member conversions.">
                <input
                  className="input-field"
                  type="number"
                  step="any"
                  min="0"
                  value={form.priceUsd}
                  placeholder="69000"
                  onChange={(e) => setForm({ ...form, priceUsd: e.target.value })}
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

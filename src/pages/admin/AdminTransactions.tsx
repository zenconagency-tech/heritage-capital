import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import type { DepositSettingsRecord, MemberRecord, PaymentSettingsRecord, TransactionRecord } from '../../services/adminApi'
import {
  createTransaction,
  deleteTransaction,
  fetchAdminDepositSettings,
  fetchAdminPaymentSettings,
  listMembers,
  listTransactions,
  updateAdminDepositSettings,
  updateAdminPaymentSettings,
  updateTransaction,
} from '../../services/adminApi'
import { AdminButton, Field, Modal, StatusNote, Th } from './AdminUi'

type TransactionForm = {
  id: string
  memberEmail: string
  name: string
  dateTime: string
  type: 'debit' | 'credit'
  status: 'successful' | 'pending' | 'failed'
  amount: string
  category: string
  affectsBalance: boolean
  fundingSource: string
}

function toLocalInput(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const emptyForm = (memberEmail = ''): TransactionForm => ({
  id: '',
  memberEmail,
  name: '',
  dateTime: toLocalInput(new Date().toISOString()),
  type: 'debit',
  status: 'successful',
  amount: '',
  category: '',
  affectsBalance: true,
  fundingSource: '',
})

const typeStyle = (type: TransactionRecord['type']) =>
  type === 'credit'
    ? 'bg-brand-50 text-brand-700'
    : 'bg-sand-100 text-brand-700'

const statusStyle = (status: TransactionRecord['status']) => {
  if (status === 'failed') return 'bg-red-50 text-red-700'
  if (status === 'pending') return 'bg-gold-50 text-gold-700'
  return 'bg-brand-50 text-brand-700'
}

function formatUsd(value: number) {
  return `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
}

export function AdminTransactions() {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([])
  const [members, setMembers] = useState<MemberRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<TransactionForm | null>(null)
  const [saving, setSaving] = useState(false)
  const [depositSettings, setDepositSettings] = useState<DepositSettingsRecord>({ depositsEnabled: true })
  const [depositSaving, setDepositSaving] = useState(false)
  const [depositNotice, setDepositNotice] = useState<string | null>(null)
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettingsRecord>({ paymentsEnabled: true })
  const [paymentSaving, setPaymentSaving] = useState(false)
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [txResult, memResult, depositResult, paymentResult] = await Promise.all([
      listTransactions(),
      listMembers(),
      fetchAdminDepositSettings(),
      fetchAdminPaymentSettings(),
    ])
    setTransactions(txResult.data ?? [])
    setMembers(memResult.data ?? [])
    if (depositResult.data?.settings) setDepositSettings(depositResult.data.settings)
    if (paymentResult.data?.settings) setPaymentSettings(paymentResult.data.settings)
    setError(
      txResult.error?.message ??
        memResult.error?.message ??
        depositResult.error?.message ??
        paymentResult.error?.message ??
        null,
    )
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([listTransactions(), listMembers(), fetchAdminDepositSettings(), fetchAdminPaymentSettings()]).then(
      ([txResult, memResult, depositResult, paymentResult]) => {
        if (!active) return
        setTransactions(txResult.data ?? [])
        setMembers(memResult.data ?? [])
        if (depositResult.data?.settings) setDepositSettings(depositResult.data.settings)
        if (paymentResult.data?.settings) setPaymentSettings(paymentResult.data.settings)
        setError(
          txResult.error?.message ??
            memResult.error?.message ??
            depositResult.error?.message ??
            paymentResult.error?.message ??
            null,
        )
        setLoading(false)
      },
    )
    return () => {
      active = false
    }
  }, [])

  async function saveDepositSettings() {
    setDepositSaving(true)
    setDepositNotice(null)
    const result = await updateAdminDepositSettings(depositSettings)
    setDepositSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    if (result.data?.settings) setDepositSettings(result.data.settings)
    setError(null)
    setDepositNotice('Deposit controls saved.')
  }

  async function savePaymentSettings() {
    setPaymentSaving(true)
    setPaymentNotice(null)
    const result = await updateAdminPaymentSettings(paymentSettings)
    setPaymentSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    if (result.data?.settings) setPaymentSettings(result.data.settings)
    setError(null)
    setPaymentNotice('Payment controls saved.')
  }

  function openEditor(transaction?: TransactionRecord) {
    if (transaction) {
      setForm({
        id: transaction.id,
        memberEmail: transaction.memberEmail,
        name: transaction.name,
        dateTime: toLocalInput(transaction.dateTime),
        type: transaction.type,
        status: transaction.status,
        amount: String(transaction.amount),
        category: transaction.category,
        affectsBalance: transaction.affectsBalance !== false,
        fundingSource: transaction.fundingSource ?? '',
      })
    } else {
      setForm(emptyForm(members[0]?.email ?? ''))
    }
  }

  async function save() {
    if (!form) return
    if (!form.memberEmail.trim() || !form.name.trim()) {
      setError('Member email and description are required.')
      return
    }
    setSaving(true)
    const payload = {
      memberEmail: form.memberEmail.trim(),
      name: form.name.trim(),
      dateTime: form.dateTime ? new Date(form.dateTime).toISOString() : new Date().toISOString(),
      type: form.type,
      status: form.status,
      amount: Number(form.amount) || 0,
      category: form.category.trim(),
      affectsBalance: form.affectsBalance,
      fundingSource: form.fundingSource.trim(),
    }
    const result = form.id
      ? await updateTransaction(form.id, payload)
      : await createTransaction(payload)
    setSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    setForm(null)
    await load()
  }

  async function remove(transaction: TransactionRecord) {
    if (!window.confirm(`Delete "${transaction.name}"?`)) return
    await deleteTransaction(transaction.id)
    await load()
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Transactions</p>
          <h1 className="mt-2 text-3xl font-semibold text-brand-950">Transaction history</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-brand-600">
            Add, edit, or remove entries in each member's transaction history.
          </p>
        </div>
        <AdminButton onClick={() => openEditor()}>
          <Plus className="size-4" aria-hidden="true" />
          Add transaction
        </AdminButton>
      </div>

      {error && (
        <div className="mt-6">
          <StatusNote tone="error">{error}</StatusNote>
        </div>
      )}

      <div className="surface-card mt-6 p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="eyebrow">Deposits</p>
            <h2 className="mt-1 text-xl font-semibold text-brand-950">Member funding</h2>
            <p className="mt-1 max-w-2xl text-sm text-brand-600">
              Allow members to fund their own balance from the dashboard's "Add money" flow.
            </p>
          </div>
          <AdminButton onClick={() => void saveDepositSettings()} disabled={depositSaving}>
            {depositSaving ? 'Saving…' : 'Save deposits'}
          </AdminButton>
        </div>

        <label className="mt-5 flex items-start gap-3 rounded-2xl border border-brand-100 p-4">
          <input
            type="checkbox"
            checked={depositSettings.depositsEnabled}
            onChange={(event) => {
              setDepositSettings({ ...depositSettings, depositsEnabled: event.target.checked })
              setDepositNotice(null)
            }}
            className="mt-0.5 size-4 rounded border-brand-300 accent-brand-700"
          />
          <span>
            <span className="block text-sm font-semibold text-brand-950">Allow member deposits</span>
            <span className="mt-0.5 block text-xs text-brand-500">
              When off, members cannot use "Add money" to credit their own balance.
            </span>
          </span>
        </label>

        {depositNotice && (
          <div className="mt-4">
            <StatusNote tone="success">{depositNotice}</StatusNote>
          </div>
        )}
      </div>

      <div className="surface-card mt-6 p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="eyebrow">Payments</p>
            <h2 className="mt-1 text-xl font-semibold text-brand-950">Member transfers</h2>
            <p className="mt-1 max-w-2xl text-sm text-brand-600">
              Allow members to send, Zelle, transfer, and pay bills from their dashboard.
            </p>
          </div>
          <AdminButton onClick={() => void savePaymentSettings()} disabled={paymentSaving}>
            {paymentSaving ? 'Saving…' : 'Save payments'}
          </AdminButton>
        </div>

        <label className="mt-5 flex items-start gap-3 rounded-2xl border border-brand-100 p-4">
          <input
            type="checkbox"
            checked={paymentSettings.paymentsEnabled}
            onChange={(event) => {
              setPaymentSettings({ ...paymentSettings, paymentsEnabled: event.target.checked })
              setPaymentNotice(null)
            }}
            className="mt-0.5 size-4 rounded border-brand-300 accent-brand-700"
          />
          <span>
            <span className="block text-sm font-semibold text-brand-950">Allow member payments</span>
            <span className="mt-0.5 block text-xs text-brand-500">
              When off, members cannot send money, use Zelle, transfer, or pay bills.
            </span>
          </span>
        </label>

        {paymentNotice && (
          <div className="mt-4">
            <StatusNote tone="success">{paymentNotice}</StatusNote>
          </div>
        )}
      </div>

      <div className="surface-card mt-6 overflow-hidden">
        {loading ? (
          <p className="px-6 py-8 text-sm font-semibold text-brand-600">Loading…</p>
        ) : (
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
              <tr>
                <Th>Member</Th>
                <Th>Description</Th>
                <Th>Date</Th>
                <Th>Type</Th>
                <Th>Status</Th>
                <Th>Amount</Th>
                <Th>Balance impact</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {transactions.map((transaction) => (
                <tr key={transaction.id}>
                  <td className="px-6 py-4 font-semibold text-brand-950">{transaction.memberEmail}</td>
                  <td className="px-6 py-4">
                    <span className="block font-medium text-brand-950">{transaction.name}</span>
                    <span className="block text-xs text-brand-500">{transaction.category || 'General'}</span>
                  </td>
                  <td className="px-6 py-4 text-brand-600">
                    {new Date(transaction.dateTime).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${typeStyle(transaction.type)}`}>
                      {transaction.type === 'credit' ? 'Credit' : 'Debit'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(transaction.status)}`}>
                      {transaction.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-semibold text-brand-950">
                    {formatUsd(transaction.amount)}
                    {transaction.fundingSource ? (
                      <span className="mt-0.5 block text-[11px] font-normal capitalize text-brand-400">
                        {transaction.fundingSource}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        transaction.affectsBalance === false
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-brand-50 text-brand-700'
                      }`}
                    >
                      {transaction.affectsBalance === false ? 'No' : 'Yes'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <AdminButton variant="ghost" onClick={() => openEditor(transaction)}>
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit
                      </AdminButton>
                      <AdminButton variant="ghost" onClick={() => void remove(transaction)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                        Delete
                      </AdminButton>
                    </div>
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-brand-500">
                    No transactions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={form !== null} title={form?.id ? 'Edit transaction' : 'Add transaction'} onClose={() => setForm(null)}>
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
            <Field label="Description">
              <input
                className="input-field"
                value={form.name}
                placeholder="Payroll deposit"
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Date & time">
                <input
                  className="input-field"
                  type="datetime-local"
                  value={form.dateTime}
                  onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                />
              </Field>
              <Field label="Category">
                <input
                  className="input-field"
                  value={form.category}
                  placeholder="Deposit"
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Type">
                <select
                  className="input-field"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as TransactionForm['type'] })}
                >
                  <option value="debit">Debit</option>
                  <option value="credit">Credit</option>
                </select>
              </Field>
              <Field label="Status">
                <select
                  className="input-field"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as TransactionForm['status'] })}
                >
                  <option value="successful">Successful</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                </select>
              </Field>
              <Field label="Amount (USD)">
                <input
                  className="input-field"
                  type="number"
                  step="any"
                  min="0"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Funding source" hint="e.g. balance, card, crypto, bank">
                <input
                  className="input-field"
                  value={form.fundingSource}
                  placeholder="balance"
                  onChange={(e) => setForm({ ...form, fundingSource: e.target.value })}
                />
              </Field>
              <label className="flex items-start gap-3 rounded-2xl border border-brand-100 p-4">
                <input
                  type="checkbox"
                  checked={form.affectsBalance}
                  onChange={(e) => setForm({ ...form, affectsBalance: e.target.checked })}
                  className="mt-0.5 size-4 rounded border-brand-300 accent-brand-700"
                />
                <span>
                  <span className="block text-sm font-semibold text-brand-950">Affects account balance</span>
                  <span className="mt-0.5 block text-xs text-brand-500">
                    Turn this off for card purchases and crypto sends that should not change cash.
                  </span>
                </span>
              </label>
            </div>
            <AdminButton onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save transaction'}
            </AdminButton>
          </div>
        )}
      </Modal>
    </div>
  )
}

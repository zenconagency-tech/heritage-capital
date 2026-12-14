import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowLeftRight,
  Banknote,
  Check,
  ChevronRight,
  Copy,
  Globe,
  HandCoins,
  Landmark,
  MessageCircle,
  ReceiptText,
  Send,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react'
import { useDashboard } from './context'
import { FormModal, Modal, ZelleMark } from './ui'
import type { ModalField } from './ui'
import { cn } from './utils'

type Errors = Record<string, string>

function amountError(raw: string, max?: number) {
  if (!raw.trim()) return 'Enter an amount'
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0) return 'Enter an amount greater than $0'
  if (max !== undefined && value > max) return 'Amount exceeds available balance'
  return null
}

// --- Transfer identifier rules ----------------------------------------------
// These are enforced again in `validateTransfer` below, which is the single
// source of truth for the client-side transfer form.
const ROUTING_NUMBER_PATTERN = /^\d{9}$/
// SWIFT/BIC: 6 letters (bank code) + 2 alphanumeric (country/location)
// + optional 3 alphanumeric (branch code).
const SWIFT_BIC_PATTERN = /^[A-Za-z]{6}[A-Za-z0-9]{2}(?:[A-Za-z0-9]{3})?$/
// Account number / IBAN: alphanumeric only, 5–34 characters.
const ACCOUNT_NUMBER_PATTERN = /^[A-Za-z0-9]{5,34}$/

const normalizeIdentifier = (value: string) => value.trim().replace(/\s+/g, '')

const maskIdentifier = (value: string) => {
  const normalized = normalizeIdentifier(value)
  return normalized.length > 4 ? `•••• ${normalized.slice(-4)}` : normalized
}

function validateTransfer(values: Record<string, string>, available: number) {
  const errors: Errors = {}
  const international = values.transferType === 'international'

  // Common field: beneficiary name is required for both transfer types.
  if (!values.to?.trim()) errors.to = 'Enter the beneficiary’s full name'

  // Common field: the receiving bank is required for both transfer types.
  if (!values.bankName?.trim()) errors.bankName = 'Enter the beneficiary’s bank name'

  if (international) {
    // International rule: SWIFT/BIC is required, 8 or 11 alphanumeric
    // characters, with the first 6 characters as letters.
    const swift = normalizeIdentifier(values.swiftCode ?? '').toUpperCase()
    if (!swift) {
      errors.swiftCode = 'SWIFT / BIC code is required for international transfers'
    } else if (!SWIFT_BIC_PATTERN.test(swift)) {
      errors.swiftCode = 'Use 8 or 11 letters and numbers, starting with 6 letters'
    }

    // Intermediary (correspondent bank) SWIFT/BIC is optional. When provided
    // it must follow the same 8/11-character format as the main SWIFT code.
    const intermediary = normalizeIdentifier(values.intermediarySwiftCode ?? '').toUpperCase()
    if (intermediary && !SWIFT_BIC_PATTERN.test(intermediary)) {
      errors.intermediarySwiftCode = 'Use 8 or 11 letters and numbers, starting with 6 letters'
    }
  } else {
    // Domestic rule: ABA routing number is required and must be exactly 9 digits.
    const routing = normalizeIdentifier(values.routingNumber ?? '')
    if (!routing) {
      errors.routingNumber = 'Routing (ABA) number is required for domestic transfers'
    } else if (!ROUTING_NUMBER_PATTERN.test(routing)) {
      errors.routingNumber = 'Routing number must be exactly 9 digits'
    }
  }

  // Common field: account number / IBAN is required and must be alphanumeric
  // with a reasonable length (5–34 characters).
  const account = normalizeIdentifier(values.accountNumber ?? '')
  if (!account) {
    errors.accountNumber = international ? 'IBAN or account number is required' : 'Account number is required'
  } else if (!ACCOUNT_NUMBER_PATTERN.test(account)) {
    errors.accountNumber = 'Use 5–34 letters and numbers'
  }

  // Common field: amount must be numeric, greater than zero, and within balance.
  const amountProblem = amountError(values.amount ?? '', available)
  if (amountProblem) errors.amount = amountProblem

  return errors
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?[\d\s().-]{7,20}$/

function validateZelle(values: Record<string, string>, available: number) {
  const errors: Errors = {}
  if (!values.recipient?.trim()) errors.recipient = 'Enter the recipient’s name'

  const contact = values.contact?.trim() ?? ''
  if (!contact) {
    errors.contact = 'Enter an email address or phone number'
  } else if (!EMAIL_PATTERN.test(contact) && !PHONE_PATTERN.test(contact)) {
    errors.contact = 'Enter a valid email address or phone number'
  }

  const amountProblem = amountError(values.amount ?? '', available)
  if (amountProblem) errors.amount = amountProblem
  return errors
}

type SendMethod = 'local' | 'international' | 'zelle'

const sendMethodOptions = [
  {
    id: 'local',
    title: 'Local bank transfer',
    description: 'Send via ACH or wire',
    icon: Landmark,
    tone: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200',
  },
  {
    id: 'international',
    title: 'International transfer',
    description: 'Send funds globally via SWIFT',
    icon: Globe,
    tone: 'bg-gold-100 text-gold-700 dark:bg-gold-400/15 dark:text-gold-200',
  },
  {
    id: 'zelle',
    title: 'Zelle',
    description: 'Send instantly to email or phone',
    icon: Zap,
    tone: 'bg-[#6D1ED4]/10 text-[#6D1ED4] dark:bg-[#6D1ED4]/25 dark:text-white',
  },
] as const

function SendModal() {
  const { modal, closeModal, transfer, sendZelle, money, fiat } = useDashboard()
  const [method, setMethod] = useState<SendMethod | null>(null)
  const open = modal === 'send'

  const close = () => {
    setMethod(null)
    closeModal()
  }

  if (!open) return null

  // Step 1 — choose a transfer method.
  if (!method) {
    return (
      <Modal open onClose={close} label="Send money">
        <div className="flex items-start justify-between gap-4 border-b border-brand-100/70 p-6 dark:border-white/10">
          <div className="flex items-start gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
              <Send className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold text-brand-950 dark:text-white">Send money</h2>
              <p className="mt-0.5 text-sm text-brand-500 dark:text-brand-400">
                Choose how you’d like to send funds.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            className="grid size-9 place-items-center rounded-lg text-brand-400 transition hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="Close dialog"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-3 p-6">
          {sendMethodOptions.map((option) => {
            const Icon = option.icon
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setMethod(option.id)}
                className="group flex w-full items-center gap-4 rounded-2xl border border-brand-100 bg-white p-4 text-left transition hover:border-brand-200 hover:bg-brand-50/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/20 dark:hover:bg-white/[0.06]"
              >
                <span className={cn('grid size-12 shrink-0 place-items-center rounded-xl', option.tone)}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-brand-950 dark:text-white">
                    {option.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-brand-500 dark:text-brand-400">
                    {option.description}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-brand-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500 dark:text-brand-500 dark:group-hover:text-white"
                  aria-hidden="true"
                />
              </button>
            )
          })}
        </div>
      </Modal>
    )
  }

  // Step 2 — Zelle has its own recipient fields.
  if (method === 'zelle') {
    return (
      <FormModal
        key="send-zelle"
        open={open}
        onClose={close}
        onBack={() => setMethod(null)}
        title="Zelle transfer"
        subtitle="Send instantly to an email address or phone number."
        accent="zelle"
        icon={<ZelleMark className="size-6 text-[13px]" />}
        submitLabel="Send with Zelle"
        fields={[
          {
            name: 'recipient',
            label: 'Recipient name',
            placeholder: 'Full name',
            autoComplete: 'name',
          },
          {
            name: 'contact',
            label: 'Email or phone number',
            placeholder: 'name@email.com or (555) 123-4567',
            hint: 'We’ll send the payment notification here',
            autoComplete: 'off',
          },
          {
            name: 'amount',
            label: 'Amount',
            type: 'number',
            prefix: '$',
            placeholder: '0.00',
            hint: `Available ${money(fiat)}`,
          },
          {
            name: 'memo',
            label: 'Memo (optional)',
            type: 'textarea',
            placeholder: 'What is this for?',
          },
        ]}
        initialValues={{ recipient: '', contact: '', amount: '', memo: '' }}
        validate={(values) => validateZelle(values, fiat)}
        onSubmit={(values) =>
          sendZelle({
            recipient: values.recipient.trim(),
            contact: values.contact.trim(),
            amount: Number(values.amount),
            memo: values.memo.trim(),
          })
        }
        successTitle="Zelle transfer sent"
        successBody={(values) =>
          `${money(Number(values.amount))} was sent to ${values.recipient.trim()} (${values.contact.trim()}).`
        }
        successMeta={(values) => [
          { label: 'Recipient', value: values.recipient.trim() },
          { label: 'Email or phone', value: values.contact.trim() },
          { label: 'Amount', value: money(Number(values.amount)) },
          { label: 'Speed', value: 'Usually within minutes' },
        ]}
      />
    )
  }

  // Step 2 — local (domestic ACH/wire) or international (SWIFT) transfer.
  const international = method === 'international'
  return (
    <FormModal
      key={method}
      open={open}
      onClose={close}
      onBack={() => setMethod(null)}
      title={international ? 'International transfer' : 'Local bank transfer'}
      subtitle={
        international
          ? 'Send funds globally via SWIFT.'
          : 'Send via ACH or wire to a U.S. bank account.'
      }
      accent="brand"
      icon={
        international ? (
          <Globe className="size-5" aria-hidden="true" />
        ) : (
          <Landmark className="size-5" aria-hidden="true" />
        )
      }
      submitLabel="Send transfer"
      fields={[
        {
          name: 'to',
          label: 'Beneficiary name',
          placeholder: 'Full legal name on the receiving account',
          autoComplete: 'name',
        },
        {
          name: 'bankName',
          label: 'Bank name',
          placeholder: 'Beneficiary’s bank',
          autoComplete: 'organization',
        },
        ...(international
          ? [
              {
                name: 'accountNumber',
                label: 'IBAN / Account number',
                placeholder: 'DE89370400440532013000',
                hint: '5–34 letters and numbers',
                autoComplete: 'off',
              },
              {
                name: 'swiftCode',
                label: 'SWIFT / BIC code',
                placeholder: 'DEUTGBKBXXX',
                hint: '8 or 11 characters: 6 letters, then letters or digits',
                autoComplete: 'off',
              },
            ]
          : [
              {
                name: 'accountNumber',
                label: 'Account number',
                placeholder: 'Account number',
                hint: '5–34 letters and numbers',
                autoComplete: 'off',
              },
              {
                name: 'routingNumber',
                label: 'Routing number',
                placeholder: '125000105',
                hint: 'Exactly 9 digits',
                autoComplete: 'off',
              },
            ]),
        {
          name: 'amount',
          label: 'Amount',
          type: 'number',
          prefix: '$',
          placeholder: '0.00',
          hint: `Available ${money(fiat)}`,
        },
        {
          name: 'memo',
          label: 'Memo (optional)',
          type: 'textarea',
          placeholder: 'Reference for this transfer',
        },
      ]}
      initialValues={{
        to: '',
        bankName: '',
        accountNumber: '',
        routingNumber: '',
        swiftCode: '',
        amount: '',
        memo: '',
      }}
      validate={(values) =>
        validateTransfer(
          { ...values, transferType: international ? 'international' : 'domestic' },
          fiat,
        )
      }
      onSubmit={(values) =>
        transfer({
          transferType: international ? 'international' : 'domestic',
          to: values.to.trim(),
          bankName: values.bankName.trim(),
          accountNumber: normalizeIdentifier(values.accountNumber ?? ''),
          routingNumber: international ? undefined : normalizeIdentifier(values.routingNumber ?? ''),
          swiftCode: international
            ? normalizeIdentifier(values.swiftCode ?? '').toUpperCase()
            : undefined,
          amount: Number(values.amount),
          memo: values.memo.trim(),
        })
      }
      successTitle="Transfer initiated"
      successBody={(values) => {
        const amount = money(Number(values.amount))
        const account = maskIdentifier(values.accountNumber ?? '')
        const bank = values.bankName.trim()
        if (international) {
          const swift = normalizeIdentifier(values.swiftCode ?? '').toUpperCase()
          return `${amount} is on its way to ${values.to.trim()} at ${bank} via international wire (SWIFT ${swift}, IBAN ${account}).`
        }
        const routing = normalizeIdentifier(values.routingNumber ?? '')
        return `${amount} is on its way to ${values.to.trim()} at ${bank} via ACH (routing ${routing}, account ${account}).`
      }}
      successMeta={(values) => [
        { label: 'Beneficiary', value: values.to.trim() },
        { label: 'Bank name', value: values.bankName.trim() },
        {
          label: 'Transfer type',
          value: international ? 'International (SWIFT)' : 'Domestic (ACH)',
        },
        international
          ? {
              label: 'SWIFT / BIC',
              value: normalizeIdentifier(values.swiftCode ?? '').toUpperCase(),
            }
          : { label: 'Routing number', value: normalizeIdentifier(values.routingNumber ?? '') },
        {
          label: international ? 'IBAN' : 'Account number',
          value: maskIdentifier(values.accountNumber ?? ''),
        },
        { label: 'Amount', value: money(Number(values.amount)) },
      ]}
    />
  )
}

function AddMoneyModal() {
  const { modal, closeModal, addMoney, money } = useDashboard()

  return (
    <FormModal
      open={modal === 'add'}
      onClose={closeModal}
      title="Add money"
      subtitle="Fund your account from a linked source."
      accent="emerald"
      icon={<Banknote className="size-5" aria-hidden="true" />}
      submitLabel="Add funds"
      fields={[
        {
          name: 'source',
          label: 'Funding source',
          type: 'select',
          options: [
            { value: 'Chase •••• 2048', label: 'Chase checking •••• 2048' },
            { value: 'Wells Fargo •••• 7710', label: 'Wells Fargo •••• 7710' },
            { value: 'Wire transfer', label: 'Wire transfer' },
          ],
        },
        { name: 'amount', label: 'Amount', type: 'number', prefix: '$', placeholder: '0.00', hint: 'Funds settle within 1 business day' },
      ]}
      initialValues={{ source: 'Chase •••• 2048', amount: '' }}
      validate={(values) => {
        const errors: Errors = {}
        const amountProblem = amountError(values.amount ?? '', 250000)
        if (amountProblem) errors.amount = amountProblem
        return errors
      }}
      onSubmit={(values) => addMoney({ amount: Number(values.amount), source: values.source })}
      successTitle="Funds on the way"
      successBody={(values) => `${money(Number(values.amount))} will land in your account shortly.`}
      successMeta={(values) => [
        { label: 'Source', value: values.source },
        { label: 'Amount', value: money(Number(values.amount)) },
      ]}
    />
  )
}

function TransferModal() {
  const { modal, closeModal, transfer, money, fiat } = useDashboard()

  return (
    <FormModal
      open={modal === 'transfer'}
      onClose={closeModal}
      title="Transfer funds"
      subtitle="Send a domestic ACH transfer or an international SWIFT wire."
      accent="brand"
      icon={<ArrowLeftRight className="size-5" aria-hidden="true" />}
      submitLabel="Start transfer"
      // Conditional fields: changing the transfer type swaps the bank
      // identifier fields without losing the common beneficiary/amount fields.
      fields={(values): ModalField[] => {
        const international = values.transferType === 'international'

        return [
          {
            name: 'transferType',
            label: 'Transfer type',
            type: 'select',
            options: [
              { value: 'domestic', label: 'Domestic — ACH / wire within the U.S.' },
              { value: 'international', label: 'International — SWIFT wire' },
            ],
          },
          {
            name: 'to',
            label: 'Beneficiary name',
            placeholder: 'Full legal name on the receiving account',
            autoComplete: 'name',
          },
          {
            name: 'bankName',
            label: 'Bank name',
            placeholder: 'Beneficiary’s bank',
            autoComplete: 'organization',
          },
          ...(international
            ? [
                {
                  name: 'swiftCode',
                  label: 'SWIFT / BIC code',
                  placeholder: 'DEUTGBKBXXX',
                  hint: '8 or 11 characters: 6 letters, then letters or digits',
                  autoComplete: 'off',
                },
                {
                  name: 'intermediarySwiftCode',
                  label: 'Intermediary SWIFT / BIC (optional)',
                  placeholder: 'CHASUS33XXX',
                  hint: 'Correspondent bank, if one routes this wire',
                  autoComplete: 'off',
                },
              ]
            : [
                {
                  name: 'routingNumber',
                  label: 'Routing (ABA) number',
                  placeholder: '125000105',
                  hint: 'Exactly 9 digits',
                  autoComplete: 'off',
                },
              ]),
          {
            name: 'accountNumber',
            label: international ? 'Account number / IBAN' : 'Account number',
            placeholder: international ? 'DE89370400440532013000' : 'Account number',
            hint: '5–34 letters and numbers',
            autoComplete: 'off',
          },
          {
            name: 'amount',
            label: 'Amount',
            type: 'number',
            prefix: '$',
            placeholder: '0.00',
            hint: `Available ${money(fiat)}`,
          },
          {
            name: 'memo',
            label: 'Memo (optional)',
            type: 'textarea',
            placeholder: 'Reference for this transfer',
          },
        ]
      }}
      initialValues={{
        transferType: 'domestic',
        to: '',
        bankName: '',
        routingNumber: '',
        swiftCode: '',
        intermediarySwiftCode: '',
        accountNumber: '',
        amount: '',
        memo: '',
      }}
      validate={(values) => validateTransfer(values, fiat)}
      onSubmit={(values) => {
        const international = values.transferType === 'international'
        transfer({
          transferType: international ? 'international' : 'domestic',
          to: values.to.trim(),
          bankName: values.bankName.trim(),
          routingNumber: international ? undefined : normalizeIdentifier(values.routingNumber ?? ''),
          swiftCode: international ? normalizeIdentifier(values.swiftCode ?? '').toUpperCase() : undefined,
          intermediarySwiftCode: international
            ? normalizeIdentifier(values.intermediarySwiftCode ?? '').toUpperCase() || undefined
            : undefined,
          accountNumber: normalizeIdentifier(values.accountNumber ?? ''),
          amount: Number(values.amount),
          memo: values.memo.trim(),
        })
      }}
      successTitle="Transfer initiated"
      successBody={(values) => {
        const international = values.transferType === 'international'
        const intermediary = normalizeIdentifier(values.intermediarySwiftCode ?? '').toUpperCase()
        const channel = international ? 'international wire' : 'ACH'
        const bankIdentifier = international
          ? `SWIFT ${normalizeIdentifier(values.swiftCode ?? '').toUpperCase()}${
              intermediary ? ` via intermediary SWIFT ${intermediary}` : ''
            }`
          : `routing ${normalizeIdentifier(values.routingNumber ?? '')}`
        const accountLabel = international ? 'IBAN' : 'account'
        return `${money(Number(values.amount))} is on its way to ${values.to.trim()} at ${values.bankName.trim()} via ${channel} (${bankIdentifier}, ${accountLabel} ${maskIdentifier(values.accountNumber ?? '')}).`
      }}
      successMeta={(values) => {
        const international = values.transferType === 'international'
        const intermediary = normalizeIdentifier(values.intermediarySwiftCode ?? '').toUpperCase()
        return [
          { label: 'Beneficiary', value: values.to.trim() },
          { label: 'Bank name', value: values.bankName.trim() },
          {
            label: 'Transfer type',
            value: international ? 'International (SWIFT)' : 'Domestic (ACH)',
          },
          international
            ? { label: 'SWIFT / BIC', value: normalizeIdentifier(values.swiftCode ?? '').toUpperCase() }
            : { label: 'Routing (ABA)', value: normalizeIdentifier(values.routingNumber ?? '') },
          ...(international && intermediary
            ? [{ label: 'Intermediary SWIFT / BIC', value: intermediary }]
            : []),
          {
            label: international ? 'IBAN' : 'Account number',
            value: maskIdentifier(values.accountNumber ?? ''),
          },
          { label: 'Amount', value: money(Number(values.amount)) },
        ]
      }}
    />
  )
}

function ZelleModal() {
  const { modal, closeModal, sendZelle, money, fiat } = useDashboard()

  return (
    <FormModal
      open={modal === 'zelle'}
      onClose={closeModal}
      title="Zelle transfer"
      subtitle="Send money in minutes to people you trust."
      accent="zelle"
      icon={<ZelleMark className="size-6 text-[13px]" />}
      submitLabel="Send with Zelle"
      fields={[
        { name: 'recipient', label: 'Recipient email or phone', placeholder: 'name@email.com' },
        { name: 'amount', label: 'Amount', type: 'number', prefix: '$', placeholder: '0.00', hint: `Available ${money(fiat)}` },
        { name: 'memo', label: 'Note (optional)', type: 'textarea', placeholder: 'Add a note' },
      ]}
      initialValues={{ recipient: '', amount: '', memo: '' }}
      validate={(values) => {
        const errors: Errors = {}
        if (!values.recipient?.trim()) errors.recipient = 'Enter an email or phone number'
        const amountProblem = amountError(values.amount ?? '', fiat)
        if (amountProblem) errors.amount = amountProblem
        return errors
      }}
      onSubmit={(values) =>
        sendZelle({ recipient: values.recipient.trim(), amount: Number(values.amount), memo: values.memo.trim() })
      }
      successTitle="Zelle transfer sent"
      successBody={(values) => `${money(Number(values.amount))} was sent to ${values.recipient.trim()}.`}
      successMeta={(values) => [
        { label: 'Recipient', value: values.recipient.trim() },
        { label: 'Amount', value: money(Number(values.amount)) },
        { label: 'Speed', value: 'Usually within minutes' },
      ]}
    />
  )
}

function PayBillModal() {
  const { modal, closeModal, payBill, money, fiat } = useDashboard()

  return (
    <FormModal
      open={modal === 'paybill'}
      onClose={closeModal}
      title="Pay a bill"
      subtitle="Schedule a one-time payment to any payee."
      accent="gold"
      icon={<ReceiptText className="size-5" aria-hidden="true" />}
      submitLabel="Pay bill"
      fields={[
        { name: 'payee', label: 'Payee', placeholder: 'Company or person' },
        {
          name: 'category',
          label: 'Category',
          type: 'select',
          options: [
            { value: 'Utilities', label: 'Utilities' },
            { value: 'Rent', label: 'Rent & mortgage' },
            { value: 'Insurance', label: 'Insurance' },
            { value: 'Credit card', label: 'Credit card' },
            { value: 'Other', label: 'Other' },
          ],
        },
        { name: 'amount', label: 'Amount', type: 'number', prefix: '$', placeholder: '0.00', hint: `Available ${money(fiat)}` },
        { name: 'memo', label: 'Memo (optional)', type: 'textarea', placeholder: 'Account or reference number' },
      ]}
      initialValues={{ payee: '', category: 'Utilities', amount: '', memo: '' }}
      validate={(values) => {
        const errors: Errors = {}
        if (!values.payee?.trim()) errors.payee = 'Enter a payee'
        const amountProblem = amountError(values.amount ?? '', fiat)
        if (amountProblem) errors.amount = amountProblem
        return errors
      }}
      onSubmit={(values) =>
        payBill({
          payee: values.payee.trim(),
          amount: Number(values.amount),
          category: values.category,
          memo: values.memo.trim(),
        })
      }
      successTitle="Bill scheduled"
      successBody={(values) => `${money(Number(values.amount))} to ${values.payee.trim()} has been scheduled.`}
      successMeta={(values) => [
        { label: 'Payee', value: values.payee.trim() },
        { label: 'Category', value: values.category },
        { label: 'Amount', value: money(Number(values.amount)) },
      ]}
    />
  )
}

function RequestModal() {
  const { modal, closeModal, requestMoney, money } = useDashboard()

  return (
    <FormModal
      open={modal === 'request'}
      onClose={closeModal}
      title="Request money"
      subtitle="Ask someone to send you funds."
      accent="emerald"
      icon={<HandCoins className="size-5" aria-hidden="true" />}
      submitLabel="Send request"
      fields={[
        { name: 'from', label: 'Request from', placeholder: 'Name, email or @handle' },
        { name: 'amount', label: 'Amount', type: 'number', prefix: '$', placeholder: '0.00' },
        { name: 'note', label: 'Note (optional)', type: 'textarea', placeholder: 'What is this request for?' },
      ]}
      initialValues={{ from: '', amount: '', note: '' }}
      validate={(values) => {
        const errors: Errors = {}
        if (!values.from?.trim()) errors.from = 'Enter who to request from'
        const amountProblem = amountError(values.amount ?? '')
        if (amountProblem) errors.amount = amountProblem
        return errors
      }}
      onSubmit={(values) =>
        requestMoney({ from: values.from.trim(), amount: Number(values.amount), note: values.note.trim() })
      }
      successTitle="Request sent"
      successBody={(values) => `We asked ${values.from.trim()} for ${money(Number(values.amount))}.`}
      successMeta={(values) => [
        { label: 'Requested from', value: values.from.trim() },
        { label: 'Amount', value: money(Number(values.amount)) },
      ]}
    />
  )
}

function CopyRow({ label, value, onCopy, copied }: { label: string; value: string; onCopy: () => void; copied: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-white/10">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">{label}</p>
        <p className="mt-0.5 truncate font-mono text-sm font-semibold text-slate-900 dark:text-white">{value}</p>
      </div>
      <button
        type="button"
        onClick={onCopy}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
      >
        {copied ? <Check className="size-3.5 text-emerald-500" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}

function BankDetailsModal() {
  const { modal, closeModal, displayName, accountNumber, routingNumber } = useDashboard()
  const [copied, setCopied] = useState<string | null>(null)
  const [lastModal, setLastModal] = useState(modal)

  if (modal !== lastModal) {
    setLastModal(modal)
    if (modal !== 'bank' && copied !== null) setCopied(null)
  }

  const copy = (key: string, value: string) => {
    void navigator.clipboard.writeText(value)
    setCopied(key)
    window.setTimeout(() => setCopied(null), 1600)
  }

  const details = [
    { key: 'holder', label: 'Account holder', value: displayName },
    { key: 'number', label: 'Account number', value: accountNumber },
    { key: 'routing', label: 'Routing number', value: routingNumber },
    { key: 'bank', label: 'Bank name', value: 'Heritage Capital, N.A.' },
    { key: 'swift', label: 'SWIFT / BIC', value: 'HCNBUS33' },
  ]

  return (
    <Modal open={modal === 'bank'} onClose={closeModal} label="Bank details">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-6 dark:border-white/10">
        <div className="flex items-start gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-gold-100 text-gold-700 dark:bg-gold-400/15 dark:text-gold-200">
            <Landmark className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Bank details</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Share these to receive a wire or ACH deposit.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={closeModal}
          className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Close dialog"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-2.5 p-6">
        {details.map((row) => (
          <CopyRow key={row.key} label={row.label} value={row.value} copied={copied === row.key} onCopy={() => copy(row.key, row.value)} />
        ))}

        <div className="mt-2 flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Deposits are FDIC insured up to $250,000 and never share your online banking password.
        </div>

        <button
          type="button"
          onClick={() => copy('all', details.map((row) => `${row.label}: ${row.value}`).join('\n'))}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
        >
          <Copy className="size-4" aria-hidden="true" />
          Copy all details
        </button>
      </div>
    </Modal>
  )
}

export function ChatPanel() {
  const { chatOpen, setChatOpen, chatMessages, sendChat, initials } = useDashboard()
  const [text, setText] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!chatOpen) return
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [chatMessages, chatOpen])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!text.trim()) return
    sendChat(text)
    setText('')
  }

  if (!chatOpen) {
    return (
      <button
        type="button"
        onClick={() => setChatOpen(true)}
        className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-950 to-brand-800 px-4 py-3 text-sm font-semibold text-white shadow-[0_20px_45px_-18px_rgba(10,27,40,0.8)] transition hover:from-brand-900 hover:to-brand-700"
        aria-label="Open live chat"
      >
        <span className="relative grid place-items-center">
          <MessageCircle className="size-5" aria-hidden="true" />
          <span className="absolute -top-1 -right-1 size-2 rounded-full bg-emerald-400 ring-2 ring-brand-950" />
        </span>
        <span className="hidden sm:inline">Live chat</span>
      </button>
    )
  }

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 flex max-h-[80vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-slide-in sm:inset-x-auto sm:right-4 sm:w-[380px] dark:border-white/10 dark:bg-[#0f1729]">
      <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-brand-950 to-brand-800 p-4 text-white">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-gold-400 text-sm font-bold text-brand-950">
            HC
          </span>
          <div>
            <p className="text-sm font-semibold">Heritage Concierge</p>
            <p className="flex items-center gap-1.5 text-[11px] text-emerald-300">
              <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              Online · replies instantly
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setChatOpen(false)}
          className="grid size-8 place-items-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white"
          aria-label="Close chat"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="h-80 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 dark:bg-[#0a1120]">
        {chatMessages.map((message) => {
          const mine = message.from === 'user'
          return (
            <div key={message.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div className={cn('max-w-[80%]', mine ? 'text-right' : 'text-left')}>
                <div
                  className={cn(
                    'inline-block rounded-2xl px-3.5 py-2.5 text-sm leading-5',
                    mine
                      ? 'rounded-br-sm bg-brand-950 text-white dark:bg-gold-400 dark:text-brand-950'
                      : 'rounded-bl-sm bg-white text-slate-700 shadow-sm dark:bg-white/10 dark:text-slate-100',
                  )}
                >
                  {message.text}
                </div>
                <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                  {mine ? initials : 'HC'} · {message.time}
                </p>
              </div>
            </div>
          )
        })}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="flex items-center gap-2 border-t border-slate-100 bg-white p-3 dark:border-white/10 dark:bg-[#0f1729]">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type a message…"
          aria-label="Chat message"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-brand-400 dark:focus:ring-brand-500/30"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-950 text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gold-400 dark:text-brand-950 dark:hover:bg-gold-300"
          aria-label="Send message"
        >
          <Send className="size-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  )
}

export function DashboardModals() {
  return (
    <>
      <SendModal />
      <AddMoneyModal />
      <TransferModal />
      <ZelleModal />
      <PayBillModal />
      <RequestModal />
      <BankDetailsModal />
    </>
  )
}
